import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import QRCode from 'qrcode';
import { formatEventDate, formatTime12h } from '../../utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';

interface TicketPassData {
  registrationCode: string;
  ticketName: string;
  participantName: string;
  participantEmail: string;
  eventTitle: string;
  eventDate: string;
  startTime: string;
  venueText: string;
  organizationName: string;
}

interface TicketPassModalProps {
  open: boolean;
  onClose: () => void;
  ticketData: TicketPassData | null;
}

export const TicketPassModal: React.FC<TicketPassModalProps> = ({ open, onClose, ticketData }) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (!ticketData || !open) return;
    const payload = JSON.stringify({
      code: ticketData.registrationCode,
      event: ticketData.eventTitle,
      attendee: ticketData.participantName,
      ticket: ticketData.ticketName,
    });
    QRCode.toDataURL(payload, { width: 220, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [ticketData, open]);

  if (!ticketData) return null;

  const handleDownloadTicketPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 760;
    canvas.height = 380;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 760, 380);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(16, 16, 728, 348);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(16, 16, 728, 76);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 13px sans-serif';
    ctx.fillText(ticketData.organizationName.toUpperCase(), 40, 44);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(ticketData.eventTitle.slice(0, 46), 40, 72);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(ticketData.participantName, 40, 140);

    ctx.fillStyle = '#475569';
    ctx.font = '15px sans-serif';
    ctx.fillText(ticketData.participantEmail, 40, 166);
    ctx.fillText(`Ticket: ${ticketData.ticketName} (Free Pass)`, 40, 206);
    ctx.fillText(
      `Date: ${formatEventDate(ticketData.eventDate)} • ${formatTime12h(ticketData.startTime)}`,
      40,
      234
    );
    ctx.fillText(`Venue: ${ticketData.venueText.slice(0, 45)}`, 40, 262);

    ctx.fillStyle = '#1d4ed8';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`ID: ${ticketData.registrationCode}`, 40, 318);

    if (qrDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 530, 130, 180, 180);
        const link = document.createElement('a');
        link.download = `${ticketData.registrationCode}-ticket.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      };
      img.src = qrDataUrl;
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Event Entry Pass</DialogTitle>
        </DialogHeader>

        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="bg-slate-900 text-white px-5 py-4">
            <div className="text-[11px] uppercase tracking-wider text-slate-300">
              {ticketData.organizationName}
            </div>
            <div className="text-lg font-bold mt-0.5">{ticketData.eventTitle}</div>
          </div>

          <div className="p-5 flex flex-col sm:flex-row justify-between gap-5 items-center">
            <div className="space-y-2 text-sm flex-1 w-full">
              <div>
                <span className="text-xs text-slate-500 block">Attendee</span>
                <span className="font-semibold text-slate-900 text-base">
                  {ticketData.participantName}
                </span>
                <div className="text-xs text-slate-500">{ticketData.participantEmail}</div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <span className="text-xs text-slate-500 block">Ticket Category</span>
                  <span className="font-medium text-slate-800">{ticketData.ticketName}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Registration ID</span>
                  <code className="font-semibold text-blue-700">{ticketData.registrationCode}</code>
                </div>
              </div>

              <div className="pt-1">
                <span className="text-xs text-slate-500 block">Date &amp; Venue</span>
                <div className="text-slate-800">
                  {formatEventDate(ticketData.eventDate)} · {formatTime12h(ticketData.startTime)}
                </div>
                <div className="text-xs text-slate-600">{ticketData.venueText}</div>
              </div>
            </div>

            {qrDataUrl && (
              <div className="flex flex-col items-center p-2 border border-slate-200 rounded-lg bg-slate-50">
                <img src={qrDataUrl} alt="Ticket QR" className="w-36 h-36" />
                <span className="text-[11px] text-slate-500 mt-1">Scan at check-in</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer size={14} />
            <span>Print</span>
          </Button>
          <Button onClick={handleDownloadTicketPng}>
            <Download size={14} />
            <span>Download Ticket PNG</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
