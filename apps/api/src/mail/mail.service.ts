import { Injectable, Logger } from '@nestjs/common';
import { createTransport, Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;

  constructor() {
    this.transporter = createTransport({
      host:   process.env.SMTP_HOST   ?? 'smtp.gmail.com',
      port:   Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER ?? '',
        pass: process.env.SMTP_PASS ?? '',
      },
    });
  }

  private get from(): string {
    const name    = process.env.MAIL_FROM_NAME  ?? 'CheapTop';
    const address = process.env.MAIL_FROM_EMAIL ?? (process.env.SMTP_USER ?? 'no-reply@cheaptop.vn');
    return `"${name}" <${address}>`;
  }

  async sendOrderConfirmation(opts: {
    to:       string;
    name:     string;
    orderId:  string;
    total:    number;
    items:    { name: string; quantity: number; total: number }[];
  }): Promise<void> {
    const itemRows = opts.items
      .map((i) => `<tr><td>${i.name}</td><td style="text-align:center">${i.quantity}</td><td style="text-align:right">${i.total.toLocaleString('vi-VN')}đ</td></tr>`)
      .join('');

    const html = `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
        <h2 style="color:#4f46e5">Xác nhận đơn hàng #${opts.orderId.slice(-8).toUpperCase()}</h2>
        <p>Xin chào <strong>${opts.name}</strong>,</p>
        <p>Đơn hàng của bạn đã được tiếp nhận thành công.</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0">
          <thead>
            <tr style="background:#f1f5f9">
              <th style="text-align:left;padding:8px">Sản phẩm</th>
              <th style="text-align:center;padding:8px">SL</th>
              <th style="text-align:right;padding:8px">Thành tiền</th>
            </tr>
          </thead>
          <tbody>${itemRows}</tbody>
          <tfoot>
            <tr style="border-top:2px solid #e2e8f0">
              <td colspan="2" style="padding:8px;font-weight:bold">Tổng cộng</td>
              <td style="text-align:right;padding:8px;font-weight:bold;color:#4f46e5">${opts.total.toLocaleString('vi-VN')}đ</td>
            </tr>
          </tfoot>
        </table>
        <p>Cảm ơn bạn đã tin tưởng CheapTop!</p>
      </div>
    `;

    await this.send({ to: opts.to, subject: `Xác nhận đơn hàng #${opts.orderId.slice(-8).toUpperCase()}`, html });
  }

  async sendPasswordReset(opts: { to: string; name: string; resetUrl: string }): Promise<void> {
    const html = `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
        <h2 style="color:#4f46e5">Đặt lại mật khẩu CheapTop</h2>
        <p>Xin chào <strong>${opts.name}</strong>,</p>
        <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.</p>
        <p style="margin:24px 0">
          <a href="${opts.resetUrl}" style="background:#4f46e5;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold">
            Đặt lại mật khẩu
          </a>
        </p>
        <p style="color:#64748b;font-size:13px">Liên kết có hiệu lực trong 1 giờ. Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>
        <p style="color:#64748b;font-size:12px">Hoặc dán link vào trình duyệt: ${opts.resetUrl}</p>
      </div>
    `;
    await this.send({ to: opts.to, subject: 'Đặt lại mật khẩu CheapTop', html });
  }

  async sendEmailVerification(opts: { to: string; name: string; verifyUrl: string }): Promise<void> {
    const html = `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
        <h2 style="color:#4f46e5">Xác nhận email CheapTop</h2>
        <p>Xin chào <strong>${opts.name}</strong>,</p>
        <p>Chào mừng bạn đến với CheapTop! Nhấn nút bên dưới để xác nhận địa chỉ email của bạn.</p>
        <p style="margin:24px 0">
          <a href="${opts.verifyUrl}" style="background:#4f46e5;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold">
            Xác nhận email
          </a>
        </p>
        <p style="color:#64748b;font-size:13px">Liên kết có hiệu lực trong 24 giờ.</p>
        <p style="color:#64748b;font-size:12px">Hoặc dán link vào trình duyệt: ${opts.verifyUrl}</p>
      </div>
    `;
    await this.send({ to: opts.to, subject: 'Xác nhận email CheapTop', html });
  }

  private async send(opts: { to: string; subject: string; html: string }): Promise<void> {
    if (!process.env.SMTP_USER) {
      this.logger.warn(`SMTP not configured — skipping email to ${opts.to}`);
      return;
    }
    try {
      await this.transporter.sendMail({ from: this.from, ...opts });
    } catch (err) {
      this.logger.error(`Failed to send email to ${opts.to}: ${(err as Error).message}`);
    }
  }
}
