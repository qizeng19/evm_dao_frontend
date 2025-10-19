'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Card,
  Typography,
  Form,
  Input,
  Button,
  Space,
  Divider,
  message,
  Flex,
  InputNumber,
  Switch,
  Tooltip,
  Row,
  Col,
  Select,
} from 'antd';
import {
  ArrowLeftOutlined,
  PieChartOutlined,
  ClockCircleOutlined,
  DollarCircleOutlined,
  PlusOutlined,
  MinusCircleOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { useAccount } from 'wagmi';
import { encodeFunctionData, parseEther } from 'viem';
import { useGovernance } from '@/hooks/useGovernance';
import {
  treasuryAbi,
  TREASURY_CONTRACT_ADDRESS,
} from '@/funcs/getAbiAndAdress';
import styles from './index.module.css';

const { Title, Paragraph, Text } = Typography;
const { TextArea } = Input;

type ShareSplitForm = {
  members: number;
  investors: number;
  market: number;
  reserved: number;
};

type DelayForm = {
  delayValue: number;
  delayUnit: 'seconds' | 'minutes' | 'hours' | 'days';
};

type InvestmentToken = {
  address?: string;
  threshold?: number;
  ratio?: number;
};

type InvestmentForm = {
  enableInvestment: boolean;
  investThresholdInETH?: number;
  investRatioInETH?: number;
  erc20Tokens?: InvestmentToken[];
};

type MemberVestingEntry = {
  tokenId?: string;
  ratio?: number;
};

type MemberVestingForm = {
  entries?: MemberVestingEntry[];
};

type TemplateFormValues = ShareSplitForm | DelayForm | InvestmentForm | MemberVestingForm;

interface ProposalTemplate<TForm extends TemplateFormValues> {
  id: string;
  name: string;
  summary: string;
  description: string;
  icon: React.ReactNode;
  target: `0x${string}`;
  functionName: string;
  signature: string;
  defaultValues: TForm;
  proposalType: string;
  transform: (values: TForm) => {
    args: unknown[];
    shareSplitData?: ShareSplitForm;
    value?: string;
  };
}

const treasuryFunction = (name: string) => {
  const fn = treasuryAbi.find(
    (item: any) => item.type === 'function' && item.name === name,
  );
  if (!fn) {
    throw new Error(`Function ${name} not found in treasury ABI`);
  }
  return fn as any;
};

const TEMPLATES: ProposalTemplate<any>[] = [
  {
    id: 'share-split',
    name: '调整 Share 分配比例',
    summary: '重新分配成员、投资者、市场和储备的 Share 份额比例。',
    description:
      '当组织希望调整未来的 Share 分配策略时使用。已分配的份额不会改变，只影响后续发行。',
    icon: <PieChartOutlined />,
    target: TREASURY_CONTRACT_ADDRESS,
    functionName: 'updateShareSplit',
    signature: 'updateShareSplit((uint8,uint8,uint8,uint8))',
    defaultValues: {
      members: 40,
      investors: 20,
      market: 20,
      reserved: 20,
    },
    proposalType: 'SHARE_SPLIT',
    transform: (values: ShareSplitForm) => {
      const members = Math.round(Number(values.members ?? 0));
      const investors = Math.round(Number(values.investors ?? 0));
      const market = Math.round(Number(values.market ?? 0));
      const reserved = Math.round(Number(values.reserved ?? 0));
      const total = members + investors + market + reserved;

      if (total !== 100) {
        throw new Error('各份额比例之和必须等于 100%。');
      }

      if ([members, investors, market, reserved].some((v) => v < 0 || v > 100)) {
        throw new Error('份额比例需在 0 - 100 之间。');
      }

      return {
        args: [[members, investors, market, reserved]],
        shareSplitData: { members, investors, market, reserved },
      };
    },
  },
  {
    id: 'member-vesting',
    name: '成员激励发放',
    summary: '将成员池份额按比例发放给指定的 Membership NFT 持有人。',
    description:
      '当 DAO 需要向具体成员发放奖励时使用。请确保成员份额充足，并在治理提案中指定每位成员的 NFT ID 与占比。',
    icon: <TeamOutlined />,
    target: TREASURY_CONTRACT_ADDRESS,
    functionName: 'vestingShare',
    signature: 'vestingShare(uint256[],uint8[])',
    defaultValues: {
      entries: [
        {
          tokenId: '',
          ratio: 100,
        },
      ],
    } satisfies MemberVestingForm,
    proposalType: 'MEMBER_VESTING',
    transform: (values: MemberVestingForm) => {
      const entries =
        values.entries
          ?.map((entry) => ({
            tokenId: entry.tokenId?.trim(),
            ratio: entry.ratio !== undefined ? Number(entry.ratio) : undefined,
          }))
          .filter((entry) => entry.tokenId) ?? [];

      if (!entries.length) {
        throw new Error('请至少添加一位需要发放的成员，并填写 NFT ID 与占比');
      }

      const tokenIds = entries.map((entry) => {
        if (!entry.tokenId || entry.tokenId === '') {
          throw new Error('成员 NFT ID 不能为空');
        }
        const numericId = Number(entry.tokenId);
        if (!Number.isInteger(numericId) || numericId < 0) {
          throw new Error(`成员 NFT ID ${entry.tokenId} 不是有效的非负整数`);
        }
        return BigInt(numericId);
      });

      const ratios = entries.map((entry) => {
        if (entry.ratio === undefined) {
          throw new Error('请输入成员占比');
        }
        const ratioValue = Math.round(Number(entry.ratio));
        if (!Number.isFinite(ratioValue) || ratioValue <= 0) {
          throw new Error('成员占比必须是大于 0 的数字');
        }
        if (ratioValue > 100) {
          throw new Error('成员占比不能超过 100');
        }
        return ratioValue;
      });

      const totalRatio = ratios.reduce((sum, value) => sum + value, 0);
      if (totalRatio !== 100) {
        throw new Error(`成员占比之和必须等于 100，目前为 ${totalRatio}`);
      }

      return {
        args: [tokenIds, ratios],
      };
    },
  },
  {
    id: 'timelock-delay',
    name: '调整执行等待时间',
    summary: '修改金库 TimeLock 的延迟，控制提案通过后等待多久才能执行。',
    description:
      '用于加强或放宽治理执行的缓冲期。延迟越久，成员有越多时间审查即将执行的操作。',
    icon: <ClockCircleOutlined />,
    target: TREASURY_CONTRACT_ADDRESS,
    functionName: 'updateDelay',
    signature: 'updateDelay(uint256)',
    defaultValues: {
      delayValue: 2,
      delayUnit: 'hours',
    } satisfies DelayForm,
    proposalType: 'TREASURY_DELAY',
    transform: (values: DelayForm) => {
      const numericValue = Number(values.delayValue ?? 0);
      if (Number.isNaN(numericValue) || numericValue < 0) {
        throw new Error('请填写合法的延迟时间。');
      }

      const multipliers = {
        seconds: 1,
        minutes: 60,
        hours: 60 * 60,
        days: 60 * 60 * 24,
      } as const;

      const unit = values.delayUnit ?? 'hours';
      const seconds = Math.floor(numericValue * multipliers[unit]);

      return {
        args: [BigInt(seconds)],
      };
    },
  },
  {
    id: 'investment-settings',
    name: '更新金库投资设置',
    summary: '调整是否开放投资、ETH 门槛以及 Share 兑换比例，可选支持多种 ERC20。',
    description:
      '当 DAO 需要开放/暂停融资，或更新投资兑换比例、支持的代币时使用。',
    icon: <DollarCircleOutlined />,
    target: TREASURY_CONTRACT_ADDRESS,
    functionName: 'updateInvestmentSettings',
    signature: 'updateInvestmentSettings((bool,uint256,uint256,address[],uint256[],uint256[]))',
    defaultValues: {
      enableInvestment: true,
      investThresholdInETH: 1,
      investRatioInETH: 1000,
      erc20Tokens: [],
    } satisfies InvestmentForm,
    proposalType: 'TREASURY_INVESTMENT',
    transform: (values: InvestmentForm) => {
      const enableInvestment = Boolean(values.enableInvestment);

      const thresholdEth = Number(values.investThresholdInETH ?? 0);
      if (enableInvestment && thresholdEth <= 0) {
        throw new Error('开启投资时需设置大于 0 的 ETH 投资门槛。');
      }

      const ratio = Number(values.investRatioInETH ?? 0);
      if (enableInvestment && ratio <= 0) {
        throw new Error('开启投资时需设置大于 0 的 ETH 兑换比例。');
      }

      const tokenEntries = (values.erc20Tokens ?? []).filter(
        (token) => token && token.address,
      ) as Required<InvestmentToken>[];

      tokenEntries.forEach((token, index) => {
        if (!token.address) {
          throw new Error(`第 ${index + 1} 个代币地址不能为空。`);
        }
        if (token.threshold === undefined || token.threshold < 0) {
          throw new Error(`请为第 ${index + 1} 个代币填写有效的投资门槛。`);
        }
        if (token.ratio === undefined || token.ratio <= 0) {
          throw new Error(`请为第 ${index + 1} 个代币填写有效的兑换比例。`);
        }
      });

      return {
        args: [
          {
            enableInvestment,
            investThresholdInETH: parseEther(String(thresholdEth)),
            investRatioInETH: BigInt(Math.floor(ratio)),
            investInERC20: tokenEntries.map((token) => token.address as `0x${string}`),
            investThresholdInERC20: tokenEntries.map((token) =>
              BigInt(Math.floor(token.threshold ?? 0)),
            ),
            investRatioInERC20: tokenEntries.map((token) =>
              BigInt(Math.floor(token.ratio ?? 0)),
            ),
          },
        ],
      };
    },
  },
];

const treasuryFunctionMap = {
  'share-split': treasuryFunction('updateShareSplit'),
  'timelock-delay': treasuryFunction('updateDelay'),
  'investment-settings': treasuryFunction('updateInvestmentSettings'),
  'member-vesting': treasuryFunction('vestingShare'),
};

export default function CreateProposal() {
  const router = useRouter();
  const { isConnected } = useAccount();
  const { createProposal } = useGovernance();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);

  const selectedTemplate = useMemo(
    () => TEMPLATES.find((tpl) => tpl.id === selectedTemplateId) || null,
    [selectedTemplateId],
  );

  useEffect(() => {
    if (selectedTemplate) {
      form.resetFields(['templateData']);
      form.setFieldsValue({
        templateId: selectedTemplate.id,
        templateData: selectedTemplate.defaultValues,
      });
    }
  }, [selectedTemplate, form]);

  const handleBack = () => {
    router.push('/proposals');
  };

  const handleTemplateClick = (templateId: string) => {
    setSelectedTemplateId(templateId);
  };

  const handleSubmit = async (values: any) => {
    if (!selectedTemplate) {
      message.warning('请先选择一个提案类型。');
      return;
    }

    if (!isConnected) {
      message.warning('请先连接钱包。');
      return;
    }

    try {
      setSubmitting(true);
      const templateValues = values.templateData as TemplateFormValues;
      const { args, shareSplitData, value } = selectedTemplate.transform(
        templateValues,
      );

      const encodedCalldata = encodeFunctionData({
        abi: [treasuryFunctionMap[selectedTemplate.id]],
        functionName: selectedTemplate.functionName as any,
        args: args as any,
      });

      await createProposal({
        title: values.title,
        description: values.description,
        proposalType: selectedTemplate.proposalType,
        targets: [selectedTemplate.target],
        values: [value ?? '0'],
        signatures: [selectedTemplate.signature],
        calldatas: [encodedCalldata],
        shareSplitData,
      });

      message.success('提案创建成功！');
      router.push('/proposals');
    } catch (error: any) {
      console.error('Failed to create proposal:', error);
      const errMsg =
        error?.message?.replace('execution reverted: ', '') ||
        '创建提案失败，请检查填写内容后重试。';
      message.error(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const renderTemplateFields = () => {
    if (!selectedTemplate) {
      return (
        <div className={styles.placeholder}>
          <Paragraph type="secondary">
            先从上方选择一个提案类型，我们会为你展示所需填写的参数。
          </Paragraph>
        </div>
      );
    }

    if (selectedTemplate.id === 'share-split') {
      return (
        <div className={styles.fieldGroup}>
          <Title level={5}>份额比例设置</Title>
          <Paragraph type="secondary">
            四项比例需加总为 <Text strong>100%</Text>，只影响未来新增 Share 的分配。
          </Paragraph>
          <Row gutter={[16, 16]}>
            <Col xs={24} md={12}>
              <Form.Item
                name={['templateData', 'members']}
                label="成员占比 (%)"
                rules={[{ required: true, message: '请输入成员占比' }]}
              >
                <InputNumber
                  min={0}
                  max={100}
                  step={1}
                  precision={0}
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name={['templateData', 'investors']}
                label="投资者占比 (%)"
                rules={[{ required: true, message: '请输入投资者占比' }]}
              >
                <InputNumber
                  min={0}
                  max={100}
                  step={1}
                  precision={0}
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name={['templateData', 'market']}
                label="市场运营占比 (%)"
                rules={[{ required: true, message: '请输入市场占比' }]}
              >
                <InputNumber
                  min={0}
                  max={100}
                  step={1}
                  precision={0}
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name={['templateData', 'reserved']}
                label="储备占比 (%)"
                rules={[{ required: true, message: '请输入储备占比' }]}
              >
                <InputNumber
                  min={0}
                  max={100}
                  step={1}
                  precision={0}
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
          </Row>
        </div>
      );
    }

    if (selectedTemplate.id === 'member-vesting') {
      return (
        <div className={styles.fieldGroup}>
          <Title level={5}>成员激励发放</Title>
          <Paragraph type="secondary">
            请输入本次要发放的成员 NFT ID 以及各自占比。占比之和必须等于 <Text strong>100%</Text>。
          </Paragraph>
          <Form.List name={['templateData', 'entries']}>
            {(fields, { add, remove }) => (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                {fields.map(({ key, name, ...restField }, index) => (
                  <div key={key} className={styles.tokenRow}>
                    <Row gutter={[16, 16]}>
                      <Col xs={24} md={12}>
                        <Form.Item
                          {...restField}
                          name={[name, 'tokenId']}
                          label="成员 NFT ID"
                          rules={[{ required: true, message: '请输入成员 NFT ID' }]}
                        >
                          <Input placeholder="例如：12" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={11}>
                        <Form.Item
                          {...restField}
                          name={[name, 'ratio']}
                          label="占比 (%)"
                          rules={[{ required: true, message: '请输入占比' }]}
                        >
                          <InputNumber min={1} max={100} style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={1}>
                        {fields.length > 1 && (
                          <Button
                            type="text"
                            danger
                            icon={<MinusCircleOutlined />}
                            onClick={() => remove(name)}
                          />
                        )}
                      </Col>
                    </Row>
                  </div>
                ))}
                <Button
                  type="dashed"
                  onClick={() => add()}
                  icon={<PlusOutlined />}
                  block
                >
                  添加成员
                </Button>
          </Space>
            )}
          </Form.List>
        </div>
      );
    }

    if (selectedTemplate.id === 'timelock-delay') {
      return (
        <div className={styles.fieldGroup}>
          <Title level={5}>延迟设置</Title>
          <Paragraph type="secondary">
            设置从提案通过到可执行之间的缓冲时间。时间越长，社区复核窗口越大。
          </Paragraph>
          <Row gutter={[16, 16]}>
            <Col xs={24} md={12}>
              <Form.Item
                name={['templateData', 'delayValue']}
                label="延迟数值"
                rules={[{ required: true, message: '请输入延迟数值' }]}
              >
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name={['templateData', 'delayUnit']}
                label="时间单位"
                rules={[{ required: true, message: '请选择时间单位' }]}
              >
                <Select
                  options={[
                    { value: 'seconds', label: '秒' },
                    { value: 'minutes', label: '分钟' },
                    { value: 'hours', label: '小时' },
                    { value: 'days', label: '天' },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>
        </div>
      );
    }

    if (selectedTemplate.id === 'investment-settings') {
      return (
        <div className={styles.fieldGroup}>
          <Title level={5}>ETH 投资配置</Title>
          <Paragraph type="secondary">
            关闭投资时，外部成员无法通过 ETH 或 ERC20 兑换 Share。
          </Paragraph>
          <Row gutter={[16, 16]}>
            <Col xs={24} md={12}>
              <Form.Item
                name={['templateData', 'enableInvestment']}
                label="是否开启投资"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                noStyle
                shouldUpdate={(prev, next) =>
                  prev?.templateData?.enableInvestment !==
                  next?.templateData?.enableInvestment
                }
              >
                {({ getFieldValue }) => {
                  const enabled = getFieldValue(['templateData', 'enableInvestment']);
                  return (
                    <Tooltip title="单位为 ETH，会自动转换为 Wei">
                      <Form.Item
                        name={['templateData', 'investThresholdInETH']}
                        label="ETH 投资门槛"
                        rules={
                          enabled
                            ? [{ required: true, message: '请输入投资门槛' }]
                            : []
                        }
                      >
                        <InputNumber
                          min={0}
                          style={{ width: '100%' }}
                          placeholder="例如：1 表示 1 ETH"
                          disabled={!enabled}
                        />
                      </Form.Item>
                    </Tooltip>
                  );
                }}
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                shouldUpdate={(prev, next) =>
                  prev?.templateData?.enableInvestment !==
                  next?.templateData?.enableInvestment
                }
                noStyle
              >
                {({ getFieldValue }) => {
                  const enabled = getFieldValue(['templateData', 'enableInvestment']);
                  return (
                    <Tooltip title="兑换比例以整数表示，例如 1000 代表 1 ETH 兑换 1000 Share">
                      <Form.Item
                        name={['templateData', 'investRatioInETH']}
                        label="ETH 兑换 Share 比例"
                        rules={
                          enabled
                            ? [{ required: true, message: '请输入兑换比例' }]
                            : []
                        }
                      >
                        <InputNumber
                          min={0}
                          style={{ width: '100%' }}
                          disabled={!enabled}
                        />
                      </Form.Item>
                    </Tooltip>
                  );
                }}
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">可选：支持的 ERC20 代币</Divider>
          <Paragraph type="secondary">
            为每种代币填写合约地址、投资门槛与兑换比例。如不需要可留空。
          </Paragraph>

          <Form.List name={['templateData', 'erc20Tokens']}>
            {(fields, { add, remove }) => (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                {fields.map(({ key, name, ...restField }, index) => (
                  <div key={key} className={styles.tokenRow}>
                    <Row gutter={[16, 16]}>
                      <Col xs={24} md={10}>
                        <Form.Item
                          {...restField}
                          name={[name, 'address']}
                          label="代币地址"
                          rules={[{ required: true, message: '请输入代币地址' }]}
                        >
                          <Input placeholder="0x..." />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={7}>
                        <Form.Item
                          {...restField}
                          name={[name, 'threshold']}
                          label="投资门槛"
                          rules={[{ required: true, message: '请输入门槛' }]}
                        >
                          <InputNumber min={0} style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={7}>
                        <Form.Item
                          {...restField}
                          name={[name, 'ratio']}
                          label="兑换比例"
                          rules={[{ required: true, message: '请输入比例' }]}
                        >
                          <InputNumber min={0} style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>
                    </Row>
                    <Button
                      type="text"
                      icon={<MinusCircleOutlined />}
                      danger
                      onClick={() => remove(name)}
                    >
                      删除此代币
                    </Button>
                  </div>
                ))}
                <Button
                  type="dashed"
                  onClick={() => add()}
                  icon={<PlusOutlined />}
                  block
                >
                  添加支持的 ERC20 代币
                </Button>
              </Space>
            )}
          </Form.List>
        </div>
      );
    }

    return null;
  };

  return (
    <Card
      className={styles.createCard}
      title={
        <Flex align="center" gap={12} className={styles.header}>
          <Button type="text" icon={<ArrowLeftOutlined />} onClick={handleBack} />
          <div>
            <Title level={4} style={{ margin: 0 }}>
              创建新提案
            </Title>
            <Text type="secondary">
              选择一个预设类型，填写必要参数即可生成治理提案。
            </Text>
          </div>
        </Flex>
      }
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          title: '',
          description: '',
          templateId: undefined,
          templateData: {},
        }}
        onFinish={handleSubmit}
      >
        <Form.Item name="templateId" hidden>
          <Input />
        </Form.Item>
        <Divider orientation="left">提案信息</Divider>
        <Form.Item
          name="title"
          label="提案标题"
          rules={[{ required: true, message: '请输入提案标题' }]}
        >
          <Input placeholder="简明扼要地描述提案目的" maxLength={120} />
        </Form.Item>

        <Form.Item
          name="description"
          label="提案描述"
          rules={[{ required: true, message: '请输入提案描述' }]}
        >
          <TextArea
            placeholder="说明提案背景、目标、影响与预期结果，帮助成员理解你的想法。"
            rows={5}
            maxLength={4000}
          />
        </Form.Item>

        <Divider orientation="left">选择提案类型</Divider>
        <div className={styles.templatesSection}>
          <div className={styles.templateGrid}>
            {TEMPLATES.map((template) => {
              const isActive = selectedTemplateId === template.id;
              return (
                <div
                  key={template.id}
                  className={`${styles.templateCard} ${
                    isActive ? styles.templateCardActive : ''
                  }`}
                  onClick={() => handleTemplateClick(template.id)}
                >
                  <div className={styles.templateIcon}>{template.icon}</div>
                  <div className={styles.templateContent}>
                    <Title level={5} className={styles.templateTitle}>
                      {template.name}
                    </Title>
                    <Paragraph className={styles.templateSummary}>
                      {template.summary}
                    </Paragraph>
                  </div>
                  <Text type="secondary" className={styles.templateMeta}>
                    {template.description}
                  </Text>
                </div>
              );
            })}
          </div>
        </div>

        <Divider orientation="left">参数设置</Divider>
        {renderTemplateFields()}

        <Form.Item style={{ marginTop: 32 }}>
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={submitting}
          >
            创建提案
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
}
