// MVP: stub email sender. Logs to console; swap with Resend later.

type EmailParams = {
  to: string;
  subject: string;
  html: string;
};

export async function sendEmail({ to, subject, html }: EmailParams) {
  // TODO: integrate Resend when RESEND_API_KEY is provided.
  console.log("[email-stub]", { to, subject });
  console.log(html.slice(0, 200));
  return { ok: true as const };
}

export const emailTemplates = {
  clientReviewLink(campaignName: string, link: string) {
    return {
      subject: `Danh sách KOC cần duyệt — ${campaignName}`,
      html: `<p>Xin chào,</p><p>Bạn có danh sách KOC cần duyệt cho campaign <b>${campaignName}</b>.</p><p><a href="${link}">${link}</a></p>`,
    };
  },
  clientReviewDone(campaignName: string, approved: number, rejected: number) {
    return {
      subject: `Client đã duyệt KOC — ${campaignName}`,
      html: `<p>Client đã hoàn tất duyệt KOC cho campaign <b>${campaignName}</b>.</p><p>Duyệt: ${approved} — Từ chối: ${rejected}</p>`,
    };
  },
  kocAddressForm(campaignName: string, link: string) {
    return {
      subject: `Bạn được mời tham gia campaign ${campaignName}`,
      html: `<p>Chúc mừng! Bạn được mời tham gia campaign <b>${campaignName}</b>.</p><p>Vui lòng cung cấp địa chỉ nhận mẫu: <a href="${link}">${link}</a></p>`,
    };
  },
  clientAddressList(campaignName: string, rows: string) {
    return {
      subject: `Danh sách địa chỉ KOC — ${campaignName}`,
      html: `<p>Danh sách địa chỉ nhận mẫu của KOC cho campaign <b>${campaignName}</b>:</p>${rows}`,
    };
  },
  kocSampleConfirm(campaignName: string, link: string) {
    return {
      subject: `Bạn đã nhận mẫu chưa? — ${campaignName}`,
      html: `<p>Mẫu sản phẩm cho campaign <b>${campaignName}</b> đã được gửi. Xác nhận giúp chúng tôi: <a href="${link}">${link}</a></p>`,
    };
  },
  kocSampleIssue(kocName: string, campaignName: string) {
    return {
      subject: `KOC báo lỗi nhận mẫu — ${campaignName}`,
      html: `<p>KOC <b>${kocName}</b> báo chưa nhận được mẫu cho campaign <b>${campaignName}</b>. Cần xử lý.</p>`,
    };
  },
  kocReminder(campaignName: string, remaining: number, link: string) {
    return {
      subject: `Nhắc đăng video — ${campaignName}`,
      html: `<p>Bạn còn thiếu ${remaining} video cho campaign <b>${campaignName}</b>. <a href="${link}">Nộp ngay</a></p>`,
    };
  },
  kocSubmitted(kocName: string, count: number, campaignName: string) {
    return {
      subject: `KOC đã nộp đủ video — ${campaignName}`,
      html: `<p>KOC <b>${kocName}</b> đã nộp đủ ${count} video cho campaign <b>${campaignName}</b>. Cần review.</p>`,
    };
  },
};
