import type { NewMessage } from '../types';

/**
 * Realistic sample inbound messages for demos and the §7 Phase-2 label
 * hand-check. Includes a forwarded-WhatsApp case (real sender inside the body).
 */
export const SAMPLES: Array<Omit<NewMessage, 'received_at'>> = [
  {
    gmail_message_id: 'seed-1',
    thread_id: 'thr-1',
    raw_from: 'Jane Okafor <jane.okafor@gmail.com>',
    raw_subject: 'Add my new car to the policy',
    body_text:
      'Hi, I just bought a 2021 Toyota RAV4 (reg LK21 ABC) and need it added to my motor policy POL-44821 from Monday. Can you sort this out? Thanks, Jane',
    is_forwarded_whatsapp: false,
  },
  {
    gmail_message_id: 'seed-2',
    thread_id: 'thr-2',
    raw_from: 'office@brokerage.example',
    raw_subject: 'Fwd: WhatsApp from client',
    body_text:
      '---------- Forwarded message ----------\nFrom: Ahmed Raza (+44 7700 900123)\n\nHi there had a small accident this morning, someone went into the back of my van on the A40. No injuries but the bumper is damaged. I want to make a claim. Policy is around POL-99110 I think.',
    is_forwarded_whatsapp: true,
  },
  {
    gmail_message_id: 'seed-3',
    thread_id: 'thr-3',
    raw_from: 'Priya Sharma <priya@example.co.uk>',
    raw_subject: 'Quick question about my renewal',
    body_text: 'When is my home insurance due for renewal this year, and will the price change much?',
    is_forwarded_whatsapp: false,
  },
  {
    gmail_message_id: 'seed-4',
    thread_id: 'thr-4',
    raw_from: 'Tom Bayer <tom.bayer@example.com>',
    raw_subject: 'Quote for landlord insurance',
    body_text: 'Could you give me a quote for landlord insurance on a 2-bed flat in Leeds? It is currently let.',
    is_forwarded_whatsapp: false,
  },
  {
    gmail_message_id: 'seed-5',
    thread_id: 'thr-5',
    raw_from: 'billing@example.com',
    raw_subject: 'Invoice attached',
    body_text: 'Please find attached your invoice for this month. Payment is due in 14 days.',
    is_forwarded_whatsapp: false,
  },
  {
    gmail_message_id: 'seed-6',
    thread_id: 'thr-6',
    raw_from: 'Marketing <promo@dealsdaily.example>',
    raw_subject: 'Congratulations you have WON a prize!!!',
    body_text: 'Click here to claim your crypto investment reward now! Unsubscribe at the bottom.',
    is_forwarded_whatsapp: false,
  },
];
