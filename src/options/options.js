// Options page script
document.addEventListener('DOMContentLoaded', function () {
  initializeDateSelects();
  loadSettings();

  const form = document.getElementById('settingsForm');
  const clearBtn = document.getElementById('clearBtn');
  const successMessage = document.getElementById('successMessage');

  // フォーム送信処理
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    saveSettings();
  });

  // クリアボタン処理
  clearBtn.addEventListener('click', function () {
    if (confirm('すべての設定を削除しますか？')) {
      clearSettings();
    }
  });

  // 生年月日のセレクトボックス初期化
  function initializeDateSelects() {
    const currentYear = new Date().getFullYear();
    const yearSelect = document.getElementById('birthYear');
    const monthSelect = document.getElementById('birthMonth');
    const daySelect = document.getElementById('birthDay');

    // 年（1950年から現在年まで）
    for (let year = currentYear; year >= 1950; year--) {
      const option = document.createElement('option');
      option.value = year;
      option.textContent = year + '年';
      yearSelect.appendChild(option);
    }

    // 月（1-12月）
    for (let month = 1; month <= 12; month++) {
      const option = document.createElement('option');
      option.value = month;
      option.textContent = month + '月';
      monthSelect.appendChild(option);
    }

    // 日（1-31日）
    for (let day = 1; day <= 31; day++) {
      const option = document.createElement('option');
      option.value = day;
      option.textContent = day + '日';
      daySelect.appendChild(option);
    }
  }

  // 設定の読み込み
  async function loadSettings() {
    try {
      const data = await chrome.storage.sync.get([
        'lastName',
        'firstName',
        'lastNameKana',
        'firstNameKana',
        'email',
        'phone',
        'zipCode',
        'prefecture',
        'city',
        'address',
        'birthYear',
        'birthMonth',
        'birthDay',
        'gender',
      ]);

      // フォームに値を設定
      Object.keys(data).forEach((key) => {
        const element = document.getElementById(key);
        if (element && data[key]) {
          element.value = data[key];
        }
      });
    } catch (error) {
      console.error('設定の読み込みに失敗しました:', error);
    }
  }

  // 設定の保存
  async function saveSettings() {
    const formData = new FormData(form);
    const settings = {};

    // フォームデータを取得
    for (let [key, value] of formData.entries()) {
      if (value.trim()) {
        settings[key] = value.trim();
      }
    }

    try {
      await chrome.storage.sync.set(settings);
      showSuccessMessage();
    } catch (error) {
      console.error('設定の保存に失敗しました:', error);
      alert('設定の保存に失敗しました。もう一度お試しください。');
    }
  }

  // 設定のクリア
  async function clearSettings() {
    try {
      await chrome.storage.sync.clear();
      form.reset();
      showSuccessMessage('設定を削除しました');
    } catch (error) {
      console.error('設定の削除に失敗しました:', error);
      alert('設定の削除に失敗しました。もう一度お試しください。');
    }
  }

  // 成功メッセージの表示
  function showSuccessMessage(message = '設定が正常に保存されました！') {
    successMessage.textContent = message;
    successMessage.style.display = 'block';
    setTimeout(() => {
      successMessage.style.display = 'none';
    }, 3000);
  }
});
