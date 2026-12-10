/** 贊助鈕、贊助卡上看得到的字 */
const SPONSOR_TITLE = '請我喝杯咖啡';

/**
 * 綠界隨喜贊助頁：首頁的贊助區（Sponsor）與標題列的贊助鈕（GameHeader，首頁與遊戲頁都有）共用
 * 網址、連結屬性、看得到的字都只寫在這裡
 */
export const SPONSOR_LINK = {
  href: 'https://payment.ecpay.com.tw/QuickCollect/PayData?%2bDPYp4kdkvngewwp7LwqtN30JIC2JQtzCRNKivpV29g%3d',
  target: '_blank',
  rel: 'noopener noreferrer',
  title: SPONSOR_TITLE,
  /** 標題列放不下完整的字時改顯示這兩個字 */
  shortTitle: '贊助',
  /** 無障礙名稱：開頭是看得到的字（label in name，WCAG 2.5.3），窄的時候顯示的「贊助」也在裡面 */
  label: `${SPONSOR_TITLE}：前往綠界隨喜贊助，可自行填寫贊助金額（在新分頁開啟）`,
} as const;
