const nodemailer = require('nodemailer');
const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');

dayjs.extend(utc);

// 1. ตั้งค่า Server (เหมือนเดิม)
const transporter = nodemailer.createTransport({
  service: 'hotmail',
  host: 'smtp.office365.com',
  port: 587,
  secure: false,
  requireTLS: true,
  auth: {
    user: 'Notify@chase.co.th',
    pass: 'Chase@123456',
  },
});

// 2. ฟังก์ชันสร้าง HTML Template (ซ่อน Column ที่เป็น null)
const getMemoHtmlTemplate = (memo, customContent) => {
  const dateStr = memo.memoDate
    ? dayjs(memo.memoDate).format('DD/MM/YYYY')
    : '-';
  const messageBody = customContent
    ? customContent
    : 'มีการอัปเดตสถานะเอกสาร Memo ในระบบ รายละเอียดดังนี้:';

  // ✅ ดึงเฉพาะชื่อแรก (ภาษาอังกฤษ) จาก fromText
  const creatorName = memo.fromText ? memo.fromText.split(',')[1].trim() : '-';

  // ✅ เช็คว่ามีข้อมูลจริงไหม (ไม่ใช่ null, undefined, หรือ string ว่าง)
  const hasReviewer =
    memo.name_review &&
    memo.name_review.trim() !== '' &&
    memo.name_review !== 'null';
  const hasApprover =
    memo.name_approve &&
    memo.name_approve.trim() !== '' &&
    memo.name_approve !== 'null';

  return `
    <!DOCTYPE html>
    <html lang="th">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { font-family: 'Sarabun', Arial, sans-serif; color: #333; line-height: 1.6; margin: 0; padding: 0; }
        .container { 
          width: 95%; 
          max-width: 1200px; 
          margin: 0 auto; 
          padding: 20px; 
          background-color: #ffffff;
        } 
        .message-box {
          background-color: #f8f9fa;
          border-left: 5px solid #0E5559;
          padding: 15px;
          margin-bottom: 20px;
          border-radius: 4px;
        }
        table { 
          width: 100%; 
          border-collapse: collapse; 
          margin-top: 15px; 
          background-color: #fff;
        }
        th { 
          background-color: #0E5559; 
          color: #ffffff; 
          padding: 12px 8px; 
          text-align: center; 
          border: 1px solid #ddd; 
          font-size: 14px; 
          white-space: nowrap; 
        }
        td { 
          padding: 10px 8px; 
          border: 1px solid #ddd; 
          font-size: 14px; 
          vertical-align: top; 
        }
        .center { text-align: center; }
        .btn-link {
          background-color: #0E5559;
          color: white !important;
          padding: 12px 30px;
          text-decoration: none;
          border-radius: 5px;
          display: inline-block;
          margin-top: 30px;
          font-weight: bold;
          font-size: 16px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h3 style="color: #0E5559;">เรียน ผู้เกี่ยวข้อง</h3>
        
        <div class="message-box">
          ${messageBody}
        </div>

        <div style="overflow-x: auto;">
          <table>
            <thead>
              <tr>
                <th style="width: 12%;">Memo No</th>
                <th style="width: 20%;">เรื่อง</th>
                <th style="width: 15%;">ผู้จัดทำ</th>
                
                ${hasReviewer ? '<th style="width: 15%;">ผู้ตรวจสอบ</th>' : ''}
                ${hasApprover ? '<th style="width: 15%;">ผู้อนุมัติ</th>' : ''}
                
                <th style="width: auto;">รายละเอียด</th> 
                <th style="width: 10%;">วันที่</th>
                <th style="width: 10%;">SLA</th>
                <th style="width: 10%;">สถานะ</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="center" style="font-weight: bold; color: #0E5559;">
                  ${memo.memoNo || '-'}
                </td>
                <td>${memo.title || '-'}</td>
                <td class="center">${creatorName}</td>
                
                ${
                  hasReviewer
                    ? `<td class="center">${memo.name_review}</td>`
                    : ''
                }
                ${
                  hasApprover
                    ? `<td class="center">${memo.name_approve}</td>`
                    : ''
                }
                
                <td>${memo.reText || '-'}</td>
                <td class="center" style="white-space: nowrap;">${dateStr}</td>
                <td class="center">
                  <strong>${memo.sla}</strong>
                </td>
                <td class="center">
                  <strong>${memo.status_Ememo}</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="center">
          <a href="http://197.1.1.131:3170/" class="btn-link">
            เข้าสู่ระบบเพื่อดูรายละเอียด
          </a>
        </div>

        <hr style="margin-top: 40px; border: 0; border-top: 1px solid #eee;">
        <p style="font-size: 12px; color: #999; text-align: center;">
          อีเมลนี้เป็นการแจ้งเตือนอัตโนมัติจากระบบ Chase Memo<br>
          กรุณาอย่าตอบกลับ (Do not reply)
        </p>
      </div>
    </body>
    </html>
  `;
};

// 3. ฟังก์ชันหลัก (เหมือนเดิม)
const sendMemoUpdateEmail = async (
  recipients,
  memoData,
  customSubject = null,
  customContent = null
) => {
  try {
    if (!recipients || recipients.length === 0) {
      console.log('⚠️ No recipients to send email.');
      return false;
    }

    const toList = Array.isArray(recipients)
      ? recipients.join(', ')
      : recipients;
    const htmlContent = getMemoHtmlTemplate(memoData, customContent);

    const subject = customSubject
      ? customSubject
      : `E-Memo : ${memoData.memoNo} - Status ${memoData.status_Ememo} - subject ${memoData.reText}`;

    const info = await transporter.sendMail({
      from: '"Memo System" <Notify@chase.co.th>',
      to: toList,
      subject: subject,
      html: htmlContent,
    });

    console.log(
      `✅ Email sent successfully to: ${toList} (ID: ${info.messageId})`
    );
    return true;
  } catch (error) {
    console.error('❌ Error sending email:', error.message);
    return false;
  }
};

module.exports = { sendMemoUpdateEmail };
