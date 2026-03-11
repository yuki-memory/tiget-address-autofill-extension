// Popup script
document.addEventListener('DOMContentLoaded', async function () {
  const statusElement = document.getElementById('status');
  const statusText = document.getElementById('statusText');
  const settingsBtn = document.getElementById('settingsBtn');
  const testBtn = document.getElementById('testBtn');

  // 設定状態を確認
  await checkSettingsStatus();

  // 設定ボタンのクリックイベント
  settingsBtn.addEventListener('click', function () {
    chrome.runtime.openOptionsPage();
    window.close();
  });

  // テストボタンのクリックイベント
  testBtn.addEventListener('click', async function () {
    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });

      if (tab.url && tab.url.includes('tiget.net')) {
        // 現在のタブがTiget.netの場合、content scriptを実行
        await chrome.tabs.sendMessage(tab.id, { action: 'testFill' });
        statusText.textContent = 'テスト実行しました';
      } else {
        statusText.textContent = 'Tiget.netのページで実行してください';
        statusElement.className = 'status disabled';
      }
    } catch (error) {
      console.error('テスト実行エラー:', error);
      statusText.textContent = 'テスト実行に失敗しました';
      statusElement.className = 'status disabled';
    }
  });

  async function checkSettingsStatus() {
    try {
      const data = await chrome.storage.sync.get(['lastName', 'email']);

      if (data.lastName && data.email) {
        statusText.textContent = '設定済み - 自動入力有効';
        statusElement.className = 'status enabled';
      } else {
        statusText.textContent = '未設定 - 設定が必要です';
        statusElement.className = 'status disabled';
      }
    } catch (error) {
      console.error('設定状態の確認エラー:', error);
      statusText.textContent = 'エラー: 設定を確認できません';
      statusElement.className = 'status disabled';
    }
  }
});
