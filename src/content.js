// Tiget Auto Fill Content Script
// Tiget.netのフォームを自動入力する

class TigetAutoFill {
  constructor() {
    this.userData = {};
    this.isProcessing = false;
    this.processedFields = new Set(); // 処理済みフィールドを追跡
    this.lastProcessTime = 0; // 最後の処理時刻
    this.debounceDelay = 1000; // 1秒のデバウンス
    this.init();
  }

  async init() {
    // ユーザーデータを取得
    await this.loadUserData();

    // ページロード完了後に自動入力を実行
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.autoFillForms());
    } else {
      this.autoFillForms();
    }

    // 動的に追加されるフォームにも対応
    this.observeFormChanges();
  }

  async loadUserData() {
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
      this.userData = data;
      console.log('ユーザーデータ読み込み完了:', this.userData);
    } catch (error) {
      console.error('ユーザーデータの取得に失敗しました:', error);
    }
  }

  autoFillForms() {
    // デバウンス処理：短時間での重複実行を防ぐ
    const now = Date.now();
    if (now - this.lastProcessTime < this.debounceDelay) {
      console.log('自動入力: デバウンス中のためスキップ');
      return;
    }
    this.lastProcessTime = now;

    if (this.isProcessing) {
      console.log('自動入力: 既に処理中のためスキップ');
      return;
    }

    this.isProcessing = true;
    console.log('=== 自動入力開始 ===');

    try {
      // 一般的なフォームフィールドの自動入力
      this.fillFormFields();

      // Tiget特有のフォーム要素の自動入力
      setTimeout(() => {
        this.fillTigetSpecificFields();
      }, 200);
    } finally {
      // 処理完了後にフラグをリセット
      setTimeout(() => {
        this.isProcessing = false;
        console.log('=== 自動入力完了 ===');
      }, 500);
    }
  }

  fillFormFields() {
    // まず分割フィールドを優先的に処理
    this.fillSplitNameFields();

    const fieldMappings = {
      // 連絡先
      email: this.userData.email,
      mail: this.userData.email,
      phone: this.userData.phone,
      tel: this.userData.phone,
      telephone: this.userData.phone,

      // 住所
      zip: this.userData.zipCode,
      zipcode: this.userData.zipCode,
      postal_code: this.userData.zipCode,
      introducer_postal: this.userData.zipCode
        ? this.userData.zipCode.replace(/[-\s]/g, '')
        : '',
      prefecture: this.userData.prefecture,
      city: this.userData.city,
      address: this.userData.address,
      introducer_adresses:
        (this.userData.prefecture || '') +
        (this.userData.city || '') +
        (this.userData.address || ''),

      // 生年月日
      birth_year: this.userData.birthYear,
      birth_month: this.userData.birthMonth,
      birth_day: this.userData.birthDay,
    };

    // 分割フィールドが見つからない場合のみ、結合した名前を使用
    const hasNameSplitFields = this.checkForNameSplitFields();
    if (!hasNameSplitFields) {
      fieldMappings.name =
        this.userData.lastName + ' ' + this.userData.firstName;
    }

    // name属性による検索（値が有効な場合のみ）
    Object.keys(fieldMappings).forEach((fieldName) => {
      const value = fieldMappings[fieldName];
      if (
        value &&
        value !== 'undefined' &&
        value !== 'undefined undefined' &&
        value.toString().trim() !== ''
      ) {
        const elements = document.querySelectorAll(
          `input[name*="${fieldName}"], select[name*="${fieldName}"]`
        );
        elements.forEach((element) => {
          this.fillElement(element, value);
        });
      }
    });

    // id属性による検索（値が有効な場合のみ）
    Object.keys(fieldMappings).forEach((fieldName) => {
      const value = fieldMappings[fieldName];
      if (
        value &&
        value !== 'undefined' &&
        value !== 'undefined undefined' &&
        value.toString().trim() !== ''
      ) {
        const elements = document.querySelectorAll(
          `input[id*="${fieldName}"], select[id*="${fieldName}"]`
        );
        elements.forEach((element) => {
          this.fillElement(element, value);
        });
      }
    });

    // placeholder属性による検索
    this.fillByPlaceholder();
  }

  checkForNameSplitFields() {
    // 分割された名前フィールドが存在するかチェック
    const splitPatterns = [
      'introducer_family_name',
      'introducer_first_name',
      'family_name',
      'given_name',
      'last_name',
      'first_name',
      'sei',
      'mei',
    ];

    for (const pattern of splitPatterns) {
      const field = document.querySelector(
        `input[name*="${pattern}"], input[id*="${pattern}"]`
      );
      if (field) {
        console.log('分割名前フィールドを発見:', pattern);
        return true;
      }
    }

    console.log('分割名前フィールドが見つからないため、結合名前を使用');
    return false;
  }

  fillByPlaceholder() {
    const placeholderMappings = {
      姓: this.userData.lastName,
      名: this.userData.firstName,
      セイ: this.userData.lastNameKana,
      メイ: this.userData.firstNameKana,
      メールアドレス: this.userData.email,
      電話番号: this.userData.phone,
      郵便番号: this.userData.zipCode,
      都道府県: this.userData.prefecture,
      市区町村: this.userData.city,
      住所: this.userData.address,
    };

    Object.keys(placeholderMappings).forEach((placeholder) => {
      const elements = document.querySelectorAll(
        `input[placeholder*="${placeholder}"], select[placeholder*="${placeholder}"]`
      );
      elements.forEach((element) => {
        this.fillElement(element, placeholderMappings[placeholder]);
      });
    });
  }

  fillTigetSpecificFields() {
    console.log('=== Tiget特有フィールド処理開始 ===');
    console.log('現在のユーザーデータ:', this.userData);

    // Tiget特有のフォーム構造に対応
    setTimeout(() => {
      // React等のSPAでの動的フォーム生成に対応するため少し遅延
      this.fillFormFields();

      // 分割された電話番号フィールドの処理
      this.fillSplitPhoneFields();

      // 性別選択
      if (this.userData.gender) {
        this.fillGenderField();
      }

      // 生年月日のセレクトボックス
      this.fillBirthDateSelects();

      // 都道府県のセレクトボックス
      this.fillPrefectureSelect();
    }, 1000);
  }

  fillSplitPhoneFields() {
    if (!this.userData.phone) {
      console.log('電話番号データが設定されていません');
      return;
    }

    // 電話番号からハイフンを削除して数字のみにする
    const phoneClean = this.userData.phone.replace(/[-\s]/g, '');

    console.log('=== 電話番号分割処理開始 ===');
    console.log('元の電話番号:', this.userData.phone);
    console.log('クリーンな電話番号:', phoneClean);
    console.log('電話番号の長さ:', phoneClean.length);

    // より正確な電話番号分割ロジック
    let part1 = '',
      part2 = '',
      part3 = '';

    if (phoneClean.length === 11) {
      // 携帯電話: 090-1234-5678
      if (
        phoneClean.startsWith('090') ||
        phoneClean.startsWith('080') ||
        phoneClean.startsWith('070')
      ) {
        part1 = phoneClean.substring(0, 3); // 090
        part2 = phoneClean.substring(3, 7); // 1234
        part3 = phoneClean.substring(7, 11); // 5678
        console.log('携帯電話として分割');
      }
    } else if (phoneClean.length === 10) {
      // 固定電話: 03-1234-5678 または 06-1234-5678
      if (phoneClean.startsWith('03') || phoneClean.startsWith('06')) {
        part1 = phoneClean.substring(0, 2); // 03
        part2 = phoneClean.substring(2, 6); // 1234
        part3 = phoneClean.substring(6, 10); // 5678
        console.log('市外局番2桁の固定電話として分割');
      } else {
        // その他の固定電話: 0123-45-6789
        part1 = phoneClean.substring(0, 4); // 0123
        part2 = phoneClean.substring(4, 6); // 45
        part3 = phoneClean.substring(6, 10); // 6789
        console.log('市外局番4桁の固定電話として分割');
      }
    } else {
      console.log('対応していない電話番号の桁数:', phoneClean.length);
    }

    console.log('分割結果:', part1, part2, part3);

    if (!part1 || !part2 || !part3) {
      console.log('分割に失敗しました');
      return;
    }

    // 分割フィールドを探してログ出力
    console.log('=== フィールド検索開始 ===');

    // まず現在のページにある電話番号関連フィールドをすべて探す
    const phoneFields = document.querySelectorAll(
      'input[type="tel"], input[name*="tel"], input[name*="phone"], input[id*="tel"], input[id*="phone"]'
    );
    console.log('見つかった電話番号フィールド数:', phoneFields.length);
    phoneFields.forEach((field, index) => {
      console.log(`フィールド${index + 1}:`, {
        id: field.id,
        name: field.name,
        placeholder: field.placeholder,
        maxLength: field.maxLength,
      });
    });

    // Tiget特有の分割フィールド
    this.fillPhoneFieldSet('introducer_tell', part1, part2, part3);

    // 他の一般的な分割パターン
    this.fillPhoneFieldSet('tel', part1, part2, part3);
    this.fillPhoneFieldSet('phone', part1, part2, part3);
    this.fillPhoneFieldSet('telephone', part1, part2, part3);
    this.fillPhoneFieldSet('contact', part1, part2, part3);

    // より汎用的な検索も試す
    this.fillGenericPhoneFields(part1, part2, part3);

    console.log('=== 電話番号分割処理終了 ===');
  }

  fillGenericPhoneFields(part1, part2, part3) {
    console.log('=== 汎用電話番号フィールド検索 ===');

    // 数字の連番でフィールドを探す
    const patterns = [
      'tel_',
      'phone_',
      'telephone_',
      'contact_',
      'tell_',
      'introducer_tell_',
      'customer_tel_',
    ];

    for (const pattern of patterns) {
      for (let i = 1; i <= 3; i++) {
        const field = document.querySelector(
          `input[name="${pattern}${i}"], input[id="${pattern}${i}"]`
        );
        if (field) {
          console.log(`${pattern}${i}フィールド発見:`, field);
          const value = i === 1 ? part1 : i === 2 ? part2 : part3;
          this.fillElement(field, value);
        }
      }
    }

    // プレースホルダーから推測
    const phoneInputs = document.querySelectorAll(
      'input[type="tel"], input[placeholder*="電話"], input[placeholder*="TEL"]'
    );
    console.log('電話番号らしきフィールド数:', phoneInputs.length);

    let phoneFieldArray = Array.from(phoneInputs);
    if (phoneFieldArray.length === 3) {
      console.log('3つの電話番号フィールドを発見、順番に入力します');
      this.fillElement(phoneFieldArray[0], part1);
      this.fillElement(phoneFieldArray[1], part2);
      this.fillElement(phoneFieldArray[2], part3);
    }
  }

  fillPhoneFieldSet(baseName, part1, part2, part3) {
    console.log(`=== ${baseName}フィールドセット検索 ===`);

    const field1 =
      document.getElementById(`${baseName}_1`) ||
      document.querySelector(`input[name="${baseName}_1"]`);
    const field2 =
      document.getElementById(`${baseName}_2`) ||
      document.querySelector(`input[name="${baseName}_2"]`);
    const field3 =
      document.getElementById(`${baseName}_3`) ||
      document.querySelector(`input[name="${baseName}_3"]`);

    console.log(
      `${baseName}_1フィールド:`,
      field1 ? '見つかった' : '見つからない'
    );
    console.log(
      `${baseName}_2フィールド:`,
      field2 ? '見つかった' : '見つからない'
    );
    console.log(
      `${baseName}_3フィールド:`,
      field3 ? '見つかった' : '見つからない'
    );

    if (field1)
      console.log(`${baseName}_1の詳細:`, {
        id: field1.id,
        name: field1.name,
        value: field1.value,
      });
    if (field2)
      console.log(`${baseName}_2の詳細:`, {
        id: field2.id,
        name: field2.name,
        value: field2.value,
      });
    if (field3)
      console.log(`${baseName}_3の詳細:`, {
        id: field3.id,
        name: field3.name,
        value: field3.value,
      });

    if (field1 && field2 && field3 && part1 && part2 && part3) {
      console.log(`${baseName}フィールドに入力開始:`, part1, part2, part3);

      // 順次入力（一度に処理せず時間差をつける）
      setTimeout(() => {
        const result1 = this.fillElement(field1, part1);
        console.log(`${baseName}_1入力結果:`, result1);

        setTimeout(() => {
          const result2 = this.fillElement(field2, part2);
          console.log(`${baseName}_2入力結果:`, result2);

          setTimeout(() => {
            const result3 = this.fillElement(field3, part3);
            console.log(`${baseName}_3入力結果:`, result3);

            // 最終確認
            setTimeout(() => {
              console.log(
                `入力後の値確認: ${field1.value}, ${field2.value}, ${field3.value}`
              );
            }, 100);
          }, 100);
        }, 100);
      }, 100);
    } else {
      console.log(
        `${baseName}フィールドセット: 必要なフィールドが不足または値が空`
      );
    }
  }

  fillSplitNameFields() {
    console.log('=== 分割名前フィールド処理開始 ===');

    // Tiget特有の分割パターン
    this.fillNameFieldSet(
      'introducer_family_name',
      'introducer_first_name',
      this.userData.lastName,
      this.userData.firstName
    );
    this.fillNameFieldSet(
      'introducer_kana_family_name',
      'introducer_kana_first_name',
      this.userData.lastNameKana,
      this.userData.firstNameKana
    );

    // 一般的な分割パターン
    this.fillNameFieldSet(
      'family_name',
      'given_name',
      this.userData.lastName,
      this.userData.firstName
    );
    this.fillNameFieldSet(
      'family_name',
      'first_name',
      this.userData.lastName,
      this.userData.firstName
    );
    this.fillNameFieldSet(
      'last_name',
      'first_name',
      this.userData.lastName,
      this.userData.firstName
    );
    this.fillNameFieldSet(
      'sei',
      'mei',
      this.userData.lastName,
      this.userData.firstName
    );

    // カナの分割フィールド
    this.fillNameFieldSet(
      'family_name_kana',
      'given_name_kana',
      this.userData.lastNameKana,
      this.userData.firstNameKana
    );
    this.fillNameFieldSet(
      'last_name_kana',
      'first_name_kana',
      this.userData.lastNameKana,
      this.userData.firstNameKana
    );
    this.fillNameFieldSet(
      'sei_kana',
      'mei_kana',
      this.userData.lastNameKana,
      this.userData.firstNameKana
    );

    console.log('=== 分割名前フィールド処理完了 ===');
  }

  fillNameFieldSet(lastNameField, firstNameField, lastName, firstName) {
    if (!lastName || !firstName) return;

    console.log(`名前フィールドを検索: ${lastNameField}, ${firstNameField}`);

    // 直接フィールド名で検索
    const field1 = document.querySelector(
      `input[name="${lastNameField}"], input[id="${lastNameField}"]`
    );
    const field2 = document.querySelector(
      `input[name="${firstNameField}"], input[id="${firstNameField}"]`
    );

    if (field1 && field2) {
      console.log(
        `${lastNameField}/${firstNameField}フィールドに入力:`,
        lastName,
        firstName
      );
      this.fillElement(field1, lastName); // 姓フィールドに姓
      this.fillElement(field2, firstName); // 名フィールドに名
      return true;
    }

    // 別パターン: _1, _2の連番
    const field1Alt = document.querySelector(
      `input[name="${lastNameField}_1"], input[id="${lastNameField}_1"]`
    );
    const field2Alt = document.querySelector(
      `input[name="${lastNameField}_2"], input[id="${lastNameField}_2"]`
    );

    if (field1Alt && field2Alt) {
      console.log(
        `${lastNameField}_1/_2フィールドに入力:`,
        lastName,
        firstName
      );
      this.fillElement(field1Alt, lastName);
      this.fillElement(field2Alt, firstName);
      return true;
    }

    return false;
  }

  fillGenderField() {
    // 性別のラジオボタンやセレクトボックスを探す
    const genderRadios = document.querySelectorAll(
      'input[type="radio"][name*="gender"], input[type="radio"][name*="性別"]'
    );
    genderRadios.forEach((radio) => {
      if (
        (this.userData.gender === 'male' &&
          (radio.value === 'male' ||
            radio.value === '男性' ||
            radio.value === '1')) ||
        (this.userData.gender === 'female' &&
          (radio.value === 'female' ||
            radio.value === '女性' ||
            radio.value === '2'))
      ) {
        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });

    const genderSelect = document.querySelector(
      'select[name*="gender"], select[name*="性別"]'
    );
    if (genderSelect && this.userData.gender) {
      const genderValue = this.userData.gender === 'male' ? '男性' : '女性';
      this.selectOptionByText(genderSelect, genderValue);
    }
  }

  fillBirthDateSelects() {
    // 生年月日のセレクトボックス
    if (this.userData.birthYear) {
      const yearSelect = document.querySelector(
        'select[name*="year"], select[name*="年"]'
      );
      if (yearSelect) {
        this.selectOptionByValue(yearSelect, this.userData.birthYear);
      }
    }

    if (this.userData.birthMonth) {
      const monthSelect = document.querySelector(
        'select[name*="month"], select[name*="月"]'
      );
      if (monthSelect) {
        this.selectOptionByValue(monthSelect, this.userData.birthMonth);
      }
    }

    if (this.userData.birthDay) {
      const daySelect = document.querySelector(
        'select[name*="day"], select[name*="日"]'
      );
      if (daySelect) {
        this.selectOptionByValue(daySelect, this.userData.birthDay);
      }
    }
  }

  fillPrefectureSelect() {
    if (this.userData.prefecture) {
      const prefectureSelect = document.querySelector(
        'select[name*="prefecture"], select[name*="都道府県"]'
      );
      if (prefectureSelect) {
        this.selectOptionByText(prefectureSelect, this.userData.prefecture);
      }
    }
  }

  fillElement(element, value) {
    if (!element) {
      console.log('fillElement: 要素が無効');
      return false;
    }

    // 値のチェックを強化
    if (
      !value ||
      value === undefined ||
      value === 'undefined' ||
      value === 'undefined undefined'
    ) {
      console.log('fillElement: 値が無効', {
        element: !!element,
        value,
        valueType: typeof value,
      });
      return false;
    }

    // 空文字列や空白のみの値もスキップ
    if (typeof value === 'string' && value.trim() === '') {
      console.log('fillElement: 空の値のためスキップ');
      return false;
    }

    // ユニークなフィールド識別子を作成
    const fieldId =
      element.id || element.name || element.outerHTML.substring(0, 100);
    const processKey = `${fieldId}:${value}`;

    // 既に処理済みの場合はスキップ
    if (this.processedFields.has(processKey)) {
      console.log('fillElement: 既に処理済みのためスキップ', processKey);
      return false;
    }

    // 電話番号分割フィールドの場合、正しい値が入っているかチェック
    if (element.name && element.name.includes('_tell_')) {
      const expectedLength = this.getExpectedPhonePartLength(element);
      if (
        element.value &&
        element.value.length === expectedLength &&
        /^\d+$/.test(element.value)
      ) {
        console.log(
          'fillElement: 電話番号フィールドに正しい値が既に入力済み',
          element.value
        );
        this.processedFields.add(processKey);
        return false;
      }
    } else if (element.value && element.value.trim()) {
      console.log('fillElement: 既に値が入っているためスキップ', element.value);
      this.processedFields.add(processKey);
      return false;
    }

    console.log('fillElement: 入力開始', {
      tagName: element.tagName,
      id: element.id,
      name: element.name,
      value,
    });

    if (element.tagName === 'INPUT') {
      element.value = value;
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));

      // フォーカスイベントも発火（一部のフォームで必要）
      element.dispatchEvent(new Event('focus', { bubbles: true }));
      element.dispatchEvent(new Event('blur', { bubbles: true }));

      console.log('fillElement: 入力完了', element.value);

      // 処理済みとしてマーク
      this.processedFields.add(processKey);
      return true;
    } else if (element.tagName === 'SELECT') {
      const result =
        this.selectOptionByValue(element, value) ||
        this.selectOptionByText(element, value);
      console.log('fillElement: セレクト結果', result);

      // 処理済みとしてマーク
      if (result) {
        this.processedFields.add(processKey);
      }
      return result;
    }

    return false;
  }

  getExpectedPhonePartLength(element) {
    if (!element.name) return 0;

    // maxlength属性があればそれを使用
    if (element.maxLength && element.maxLength > 0) {
      return element.maxLength;
    }

    // フィールド名から推測
    if (element.name.includes('_tell_1') || element.name.includes('_1')) {
      return 3; // 090
    } else if (
      element.name.includes('_tell_2') ||
      element.name.includes('_2')
    ) {
      return 4; // 1234
    } else if (
      element.name.includes('_tell_3') ||
      element.name.includes('_3')
    ) {
      return 4; // 5678
    }

    return 0;
  }

  selectOptionByValue(selectElement, value) {
    const option = selectElement.querySelector(`option[value="${value}"]`);
    if (option) {
      selectElement.value = value;
      selectElement.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    return false;
  }

  selectOptionByText(selectElement, text) {
    const options = selectElement.querySelectorAll('option');
    for (let option of options) {
      if (option.textContent.includes(text)) {
        selectElement.value = option.value;
        selectElement.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
    }
    return false;
  }

  observeFormChanges() {
    let mutationTimeout = null;

    // MutationObserverでページの変更を監視
    const observer = new MutationObserver((mutations) => {
      let hasRelevantChanges = false;

      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          // フォーム関連の要素が追加されたかチェック
          for (let node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (
                node.tagName === 'FORM' ||
                node.tagName === 'INPUT' ||
                node.tagName === 'SELECT' ||
                node.querySelector('form, input, select')
              ) {
                hasRelevantChanges = true;
                break;
              }
            }
          }
        }
      });

      if (hasRelevantChanges) {
        // デバウンス処理：連続した変更を1回にまとめる
        if (mutationTimeout) {
          clearTimeout(mutationTimeout);
        }

        mutationTimeout = setTimeout(() => {
          console.log(
            'MutationObserver: フォーム要素の変更を検知、自動入力を実行'
          );
          this.autoFillForms();
        }, 800);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }
}

// メッセージリスナーを追加（ポップアップからのテスト実行用）
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'testFill') {
    if (window.tigetAutoFill) {
      window.tigetAutoFill.autoFillForms();
      sendResponse({ success: true });
    } else {
      sendResponse({ success: false, error: 'AutoFill instance not found' });
    }
  }
});

// ページ読み込み時に自動実行
if (document.location.hostname === 'tiget.net') {
  window.tigetAutoFill = new TigetAutoFill();
}
