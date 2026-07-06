/**
 * 線上金錢卦 ─ 後端(Google Apps Script)v2
 * 支援:一事多卦(每一卦寫入一列)、擲骰強取動爻紀錄
 *
 * 部署步驟:
 * 1. 建立一個 Google Sheet,複製其 ID 貼到 SHEET_ID
 * 2. 在 LINE Developers 取得你 OA 的 Channel Access Token 貼到 LINE_TOKEN
 *    (LINE Notify 已停止服務,改用 Messaging API push)
 * 3. ADMIN_USER_ID 填你自己的 LINE userId(Uxxxxxxxx...)
 * 4. 部署 → 新增部署 → 網頁應用程式
 *    執行身分:我 / 存取權:任何人
 * 5. 把產生的網址貼回前端 coin-oracle.html 的 WEBHOOK_URL
 */

const SHEET_ID      = "";   // Google Sheet ID
const SHEET_NAME    = "起卦紀錄";
const LINE_TOKEN    = "";   // LINE Messaging API Channel Access Token
const ADMIN_USER_ID = "";   // 你自己的 LINE userId
const NOTIFY_EMAIL  = "";   // 備用:填 Email 也會寄信通知

function doPost(e) {
  const d = JSON.parse(e.postData.contents);

  // ── 1. 寫入 Google Sheet(每一卦一列,同一編號串起同場占卜) ──
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(["時間","編號","暱稱","主問","分卦","六爻(下→上)",
                  "本卦","動爻","變卦","強取(骰)","擲幣明細","解卦回覆","狀態"]);
    sh.setFrozenRows(1);
  }
  (d.casts || []).forEach(function(c){
    sh.appendRow([
      d.time, d.id, d.nick, d.question,
      c.label || "",
      (c.lines || []).join(","),
      c.ben, c.moving, c.bian,
      c.forced || "",
      JSON.stringify(c.tosses),
      "",          // 解卦回覆:你解完卦貼在這裡,自動留檔
      "待解卦"
    ]);
  });

  // ── 2. LINE 推播通知你 ──
  if (LINE_TOKEN && ADMIN_USER_ID) {
    UrlFetchApp.fetch("https://api.line.me/v2/bot/message/push", {
      method: "post",
      contentType: "application/json",
      headers: { Authorization: "Bearer " + LINE_TOKEN },
      payload: JSON.stringify({
        to: ADMIN_USER_ID,
        messages: [{ type: "text", text: "🔔 新起卦!\n\n" + d.summary }]
      }),
      muteHttpExceptions: true
    });
  }

  // ── 3. Email 備援通知 ──
  if (NOTIFY_EMAIL) {
    MailApp.sendEmail(NOTIFY_EMAIL, "新起卦:" + d.nick + "(" + d.id + ")", d.summary);
  }

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
