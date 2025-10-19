export function generateBeijingTime() {
    // 创建一个表示当前时间的 Date 对象
    const now = new Date();
    
    // 获取北京时间的时间戳（UTC+8）
    const beijingTime = new Date(now.getTime() + (8 * 60 * 60 * 1000));
    
    // 格式化年月日
    const year = beijingTime.getUTCFullYear();
    const month = String(beijingTime.getUTCMonth() + 1).padStart(2, '0');
    const day = String(beijingTime.getUTCDate()).padStart(2, '0');
    
    // 格式化时分秒
    const hours = String(beijingTime.getUTCHours()).padStart(2, '0');
    const minutes = String(beijingTime.getUTCMinutes()).padStart(2, '0');
    const seconds = String(beijingTime.getUTCSeconds()).padStart(2, '0');
    
    // 组合成 ISO 8601 格式
    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}+08:00`;
  }
  
