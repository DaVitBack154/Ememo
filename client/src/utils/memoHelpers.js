/**
 * Helper functions สำหรับ Memo Form
 */

export const ARRAY_HELPERS = {
  A: (v) => (Array.isArray(v) ? v : []),
  trim: (s) => String(s ?? '').trim(),
  norm: (v) =>
    String(v ?? '')
      .trim()
      .toLowerCase(),
};

/**
 * แปลง list เป็น String (สำหรับ toText)
 * Format: "Name,Position,Email,ID"
 */
export const formatToString = (list) => {
  const { A, trim } = ARRAY_HELPERS;

  return A(list)
    .map((item) => {
      if (typeof item === 'object') {
        const name = trim(item?.name_en);
        const pos = trim(item?.position);
        const email = trim(item?.email);
        const id = trim(item?.userID_Flow || item?.empId);

        return name
          ? `${name}${pos ? ',' + pos : ''}${email ? ',' + email : ''}${
              id ? ',' + id : ''
            }`
          : '';
      }
      return trim(item);
    })
    .filter(Boolean);
};

/**
 * แปลง list เป็น JSON Array (สำหรับ ccText, reviewText)
 * Format: { no, name, position, email, userID_Flow }
 */
export const formatToJSON = (list) => {
  const { A, trim } = ARRAY_HELPERS;

  return A(list)
    .filter((item) => item && (item.name_en || typeof item === 'string'))
    .map((item, index) => {
      if (typeof item === 'object') {
        return {
          no: index + 1,
          name: trim(item?.name_en),
          position: trim(item?.position),
          email: trim(item?.email),
          userID_Flow: item.userID_Flow || item.empId || null,
        };
      }
      return {
        no: index + 1,
        name: trim(item),
        position: '',
        email: '',
        userID_Flow: null,
      };
    });
};

/**
 * ดึง userID_Flow ทั้งหมดจาก lists หลายตัว
 */
export const getAllUserIds = (toList, ccList, reviewList) => {
  const { A } = ARRAY_HELPERS;

  const extractIds = (list) =>
    A(list)
      .map((item) => item?.userID_Flow)
      .filter(Boolean);

  return Array.from(
    new Set([
      ...extractIds(toList),
      ...extractIds(ccList),
      ...extractIds(reviewList),
    ])
  ).join(',');
};

/**
 * สร้าง FormData สำหรับส่งไป Backend
 */
export const buildFormData = (params) => {
  const {
    typeId,
    title,
    engName,
    thaiName,
    toTextStringArr,
    ccJsonData,
    reviewJsonData,
    relation_userID,
    values,
    extraData,
    uploadFiles,
    FILE_TYPE_MAP,
  } = params;

  const { A } = ARRAY_HELPERS;
  const fd = new FormData();

  // Basic fields
  fd.append('typeId', String(typeId));
  fd.append(
    'memoDate',
    values.memoDate ? values.memoDate.toISOString() : new Date().toISOString()
  );
  fd.append('title', title);
  fd.append('sla', values.sla || '');
  fd.append('companyName', values.companyName || '');
  fd.append('flash_type', values.flash_type || '');

  // Text fields
  fd.append('toText', toTextStringArr.join(', '));
  fd.append('ccText', JSON.stringify(ccJsonData));
  fd.append('reviewText', JSON.stringify(reviewJsonData));

  fd.append('fromText', `${engName},${thaiName}`);
  fd.append('reText', values.reText || '');
  fd.append('extraData', JSON.stringify(extraData));
  fd.append('relation_userID', relation_userID);

  // Append files
  const appendFiles = (files, type) => {
    A(files).forEach((f) => {
      const raw = f.originFileObj ?? f;
      fd.append('files', raw);
      fd.append('fileTypes', type);
    });
  };

  appendFiles(uploadFiles.idCard, FILE_TYPE_MAP.idCard);
  appendFiles(uploadFiles.bankSlip, FILE_TYPE_MAP.bankSlip);
  appendFiles(uploadFiles.contract, FILE_TYPE_MAP.contract);
  appendFiles(uploadFiles.otherDoc, FILE_TYPE_MAP.otherDoc);

  return fd;
};

/**
 * สร้าง extraData สำหรับ MEMO_01 (ฝั่งผิด-ถูก)
 */
export const buildMemo01ExtraData = (wrongSelected, trueSelected, values) => {
  return {
    wrongAccNo: wrongSelected?.CustomerID || values.fail_numbersin || '',
    wrongAccName: wrongSelected
      ? `${wrongSelected?.TCustomerName || ''} ${
          wrongSelected?.TCustomerSurname || ''
        }`.trim()
      : values.fail_namesin || '',
    wrongNumberBank:
      wrongSelected?.AccountingData?.[0]?.AccountingNumber ||
      values.fail_numberbank ||
      '',
    wrongTypeBank:
      wrongSelected?.AccountingData?.[0]?.AccountingType ||
      values.fail_typebank ||
      '',
    wrongBankName:
      wrongSelected?.AccountingData?.[0]?.institutionNameThai ||
      values.fail_bank ||
      '',
    wrongNameBank: wrongSelected?.TCompanyName || values.fail_namebank || '',
    wrongCompanyID: wrongSelected?.CompanyID || values.fail_companyID || '',

    correctAccNo: trueSelected?.CustomerID || values.collec_numbersin || '',
    collec_idCard: trueSelected?.PersonalID || values.collec_idCard || '',
    correctAccName: trueSelected
      ? `${trueSelected?.TCustomerName || ''} ${
          trueSelected?.TCustomerSurname || ''
        }`.trim()
      : values.collec_namesin || '',
    correctNumberBank:
      trueSelected?.AccountingNumber || values.collec_numberbank || '',
    correctBankName:
      trueSelected?.institutionNameThai || values.collec_bank || '',
    correctTypeBank: trueSelected?.AccountingType || values.collec_typebank,
    correctNameBank: trueSelected?.TCompanyName || values.collec_namebank || '',

    amount:
      typeof wrongSelected?.PayAmount === 'number'
        ? wrongSelected.PayAmount
        : values.amount
        ? Number(values.amount)
        : undefined,
    transferDate: wrongSelected?.PayDate
      ? new Date(wrongSelected.PayDate).toISOString()
      : values.date_action
      ? new Date(values.date_action).toISOString()
      : undefined,
    reason: values.detail,
  };
};

/**
 * สร้าง extraData สำหรับ MEMO_04 (Free-Form)
 */
export const buildMemo04ExtraData = (editorContent, totalPages) => {
  return {
    detail: editorContent,
    totalPages: totalPages || 1,
  };
};
