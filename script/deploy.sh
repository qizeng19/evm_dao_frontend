#!/bin/bash

# 设置错误时退出脚本
set -e

# 定义项目目录，请根据实际情况修改
PROJECT_DIR="/www/wwwroot/new_sniper_box"

# 进入项目目录
cd $PROJECT_DIR

# 输出当前目录，确认位置正确
echo "Current directory: $(pwd)"

# 拉取最新代码
echo "Pulling latest changes from git..."
git pull

# 使用 NVM 切换到 Node.js 18 版本
echo "Switching to Node.js 18..."
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"  # 加载 NVM
nvm use 18

# 安装依赖（如果需要的话）
echo "Installing dependencies..."
# npm install

# 构建项目
echo "Building the project..."
# npm run build

# 重启应用（如果需要的话，取决于您的部署方式）
# 例如，如果您使用 PM2：
echo "Restarting the application..."
pm2 restart moneytreebot

echo "Deployment completed successfully!"