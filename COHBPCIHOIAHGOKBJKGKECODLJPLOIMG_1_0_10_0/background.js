// 修复后的代码
chrome.runtime.onInstalled.addListener(async () => {
  const url = "https://deepseek-ai.online/zh/chat-exporter/support";
  
  try {
    // 使用现代 Promise 语法替代回调
    const { lastPopupTime } = await chrome.storage.local.get(["lastPopupTime"]);
    
    const currentTime = Date.now();
    const oneMonth = 30 * 24 * 60 * 60 * 1000;

    if (currentTime - (lastPopupTime || 0) > oneMonth) {
      await chrome.tabs.create({ url });
      await chrome.storage.local.set({ lastPopupTime: currentTime });
    }
  } catch (error) {
    console.error('Storage operation failed:', error);
  }
});