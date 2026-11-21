import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPage, { type LegalSection } from '@/components/layout/LegalPage';
import { BRAND } from '@/lib/brand';

export const metadata: Metadata = {
  title: `Privacy Policy — ${BRAND.shortName}`,
  description: `How ${BRAND.name} collects, uses and protects your personal data.`,
};

const sections: LegalSection[] = [
  {
    id: 'who-we-are',
    title: 'Who we are',
    body: (
      <>
        <p>
          {BRAND.name} (&ldquo;{BRAND.shortName}&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) runs an online learning platform for
          UPSC, APSC and State PSC aspirants. This policy explains what personal data we collect, why, and the choices you have. It
          is written with India&apos;s Digital Personal Data Protection Act, 2023 and the Information Technology Act, 2000 in mind.
        </p>
      </>
    ),
  },
  {
    id: 'data-we-collect',
    title: 'Data we collect',
    body: (
      <>
        <h3>Information you give us</h3>
        <ul>
          <li><strong>Account details:</strong> name, email address, phone number and password (stored only in encrypted, hashed form).</li>
          <li><strong>Profile details (optional):</strong> photo, date of birth, gender, city, state, pincode, target exam and target year.</li>
          <li><strong>Messages:</strong> anything you send us by email, phone or in live-class chat and Q&amp;A.</li>
        </ul>
        <h3>Information collected when you use the Platform</h3>
        <ul>
          <li><strong>Device information:</strong> a device identifier, device name and type, operating system and app version — used to enforce the 2-device limit and offline downloads.</li>
          <li><strong>Log and security data:</strong> IP address, browser/user agent, login times, failed login attempts and security events.</li>
          <li><strong>Learning activity:</strong> courses enrolled, lessons and videos watched, playback progress, live-class attendance, downloads and test results.</li>
        </ul>
        <h3>Payment information</h3>
        <p>
          Payments are handled by Razorpay. We receive the order and payment reference, amount, currency and status — <strong>we never
          see or store your full card, UPI or bank details.</strong>
        </p>
      </>
    ),
  },
  {
    id: 'how-we-use',
    title: 'How we use your data',
    body: (
      <ul>
        <li>To create and manage your account and give you access to the courses you enrol in;</li>
        <li>To run live classes, stream videos, track your progress and show your analytics;</li>
        <li>To process payments, issue receipts and handle refunds;</li>
        <li>To protect our content and your account — for example, device limits, watermarking videos with your account details, and detecting suspicious logins or content sharing;</li>
        <li>To send you service messages such as email verification, password resets, class schedules and announcements;</li>
        <li>To answer your questions and improve the Platform;</li>
        <li>To meet legal, tax and accounting obligations.</li>
      </ul>
    ),
  },
  {
    id: 'sharing',
    title: 'Who we share it with',
    body: (
      <>
        <p>We do not sell your personal data. We share it only with:</p>
        <ul>
          <li><strong>Service providers</strong> who help us run the Platform — payment processing (Razorpay), live-class video infrastructure, cloud hosting, storage and email delivery — only as needed to provide their service;</li>
          <li><strong>Your faculty,</strong> who can see your name, attendance and progress in courses they teach;</li>
          <li><strong>Authorities,</strong> when required by law or to protect our rights, users or the public.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'watermark',
    title: 'Video watermarking',
    body: (
      <p>
        To discourage piracy, videos you watch display a visible watermark that identifies your account: your display name or
        email, a short account ID and a partly masked phone number. It appears only on your own screen while you watch — and in any
        recording made of it.
      </p>
    ),
  },
  {
    id: 'cookies',
    title: 'Cookies and local storage',
    body: (
      <p>
        We use essential cookies and browser storage to keep you signed in, remember your device and keep your session secure.
        These are required for the Platform to work. We do not use third-party advertising cookies.
      </p>
    ),
  },
  {
    id: 'security',
    title: 'How we protect your data',
    body: (
      <p>
        We use encrypted connections (HTTPS), hashed passwords, access controls and monitoring of security events. No system is
        perfectly secure, so please use a strong, unique password and tell us immediately if you notice anything unusual on your account.
      </p>
    ),
  },
  {
    id: 'retention',
    title: 'How long we keep it',
    body: (
      <p>
        We keep your account data for as long as your account is active. If you ask us to delete your account, we delete or anonymise
        your personal data within a reasonable time, except records we must keep by law (for example, payment and tax records) or to
        resolve disputes and prevent fraud.
      </p>
    ),
  },
  {
    id: 'your-rights',
    title: 'Your rights',
    body: (
      <>
        <p>You can:</p>
        <ul>
          <li>Access and get a summary of the personal data we hold about you;</li>
          <li>Correct or update inaccurate information (most of it directly from your profile);</li>
          <li>Ask us to delete your account and personal data;</li>
          <li>Withdraw consent for optional uses — this will not affect processing already carried out;</li>
          <li>Nominate a person to exercise these rights on your behalf in case of death or incapacity;</li>
          <li>Raise a grievance with us, and if unresolved, with the Data Protection Board of India.</li>
        </ul>
        <p>
          To use any of these rights, email <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a> from your registered email address.
        </p>
      </>
    ),
  },
  {
    id: 'children',
    title: 'Children',
    body: (
      <p>
        The Platform is intended for users aged 18 and above. If you are under 18, you may use it only with the verifiable consent of a
        parent or legal guardian. If we learn that we have collected data from a child without such consent, we will delete it.
      </p>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    body: (
      <p>
        We may update this policy from time to time. We will change the &ldquo;Last updated&rdquo; date above and notify you of
        significant changes by email or on the Platform.
      </p>
    ),
  },
  {
    id: 'grievance',
    title: 'Contact and grievance officer',
    body: (
      <>
        <p>For privacy questions or complaints, contact our Grievance Officer:</p>
        <p>
          Grievance Officer, {BRAND.name}
          <br />
          Email: <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
          <br />
          Phone: <a href={`tel:${BRAND.phone}`}>{BRAND.phoneDisplay}</a>
        </p>
        <p>We aim to acknowledge complaints within 48 hours and resolve them within 30 days.</p>
        <p>This policy should be read together with our <Link href="/terms">Terms of Service</Link>.</p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="28 October 2026"
      intro={
        <p>
          Your privacy matters to us. This policy explains, in plain language, what information {BRAND.shortName} collects when you
          use our website and apps, how we use it, and the control you have over it.
        </p>
      }
      sections={sections}
    />
  );
}
