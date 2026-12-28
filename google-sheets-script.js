/**
 * SOLD DZ — كود ربط الطلبات التلقائي مع Google Sheets (سريع ومجاني 100%)
 *
 * طريقة التثبيت في دقيقة واحدة:
 * 1. افتح جدول Google Sheets جديد -> Extensions (الإضافات) -> Apps Script
 * 2. امسح الكود الموجود والصق هذا الكود بالكامل ثم اضغط Save (حفظ)
 * 3. اضغط Deploy (نشر) -> New deployment -> اختر Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. انسخ رابط الـ Web app الذي يظهر لك والصقه في بوابة التاجر (/merchant)
 *    داخل خانة "رابط Google Sheets Apps Script Webhook" ثم اضغط حفظ.
 */

const HEADERS = [
  'رقم الطلب',
  'التاريخ والوقت',
  'الحالة',
  'الاسم الكامل',
  'رقم الهاتف',
  'رقم الولاية',
  'الولاية',
  'البلدية / العنوان',
  'نوع التوصيل',
  'تفاصيل المنتجات والمقاسات',
  'عدد القطع',
  'سعر المنتجات (دج)',
  'التخفيض (دج)',
  'سعر التوصيل (دج)',
  'المجموع النهائي (دج)',
  'ملاحظات الزبون'
];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);

  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#EFE8DC');
      sheet.setFrozenRows(1);
    }

    const data = JSON.parse(e.postData.contents || '{}');
    const itemsText = data.productsSummary ||
      (data.items || [])
        .map(function (i) {
          return i.productName + ' [' + i.colorName + ' - ' + i.size + '] ×' + i.qty;
        })
        .join(' | ');

    const phoneText = data.phone ? "'" + String(data.phone).replace(/^'+/, '') : '';

    sheet.appendRow([
      data.orderId || '',
      data.createdAtLocal || data.createdAt || new Date().toLocaleString('ar-DZ'),
      'جديد',
      data.fullName || '',
      phoneText,
      data.wilayaCode || '',
      data.wilayaName || '',
      data.commune || '',
      data.deliveryType === 'desk' ? 'للمكتب (Stop Desk)' : 'للمنزل',
      itemsText,
      Number(data.totalItems) || 1,
      Number(data.subtotal) || 0,
      Number(data.discount) || 0,
      Number(data.shippingFee) || 0,
      Number(data.total) || 0,
      data.notes || ''
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
