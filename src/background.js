// Background script for Tiget Auto Fill
chrome.runtime.onInstalled.addListener(() => {
  console.log('Tiget Auto Fill extension installed');
});

// 拡張機能アイコンがクリックされた時の処理
chrome.action.onClicked.addListener((tab) => {
  // 設定ページを開く
  chrome.runtime.openOptionsPage();
});
