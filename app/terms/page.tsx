import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPage, { type LegalSection } from '@/components/layout/LegalPage';
import { BRAND } from '@/lib/brand';

export const metadata: Metadata = {
  title: `Terms of Service — ${BRAND.shortName}`,
  description: `The terms that govern your use of the ${BRAND.name} learning platform.`,
};

const sections: LegalSection[] = [
  {
    id: 'acceptance',
    title: 'Acceptance of these terms',
    body: (
      <>
        <p>
          These Terms of Service (&ldquo;Terms&rdquo;) are an agreement between you and {BRAND.name} (&ldquo;{BRAND.shortName}&rdquo;,
          &ldquo;we&rdquo;, &ldquo;us&rdquo;). They apply to our website, mobile apps, live classes, recorded lectures, test series,
          study materials and any other service we provide (together, the &ldquo;Platform&rdquo;).
        </p>
        <p>
          By creating an account or using the Platform you confirm that you have read and accept these Terms and our{' '}
          <Link href="/privacy">Privacy Policy</Link>. If you do not agree, please do not use the Platform.
        </p>
      </>
    ),
  },
  {
    id: 'eligibility',
    title: 'Eligibility and accounts',
    body: (
      <>
        <ul>
          <li>You must be at least 18 years old, or use the Platform with the consent and supervision of a parent or legal guardian.</li>
          <li>The information you give us at registration must be accurate and kept up to date.</li>
          <li>You are responsible for keeping your password confidential and for all activity under your account. Tell us immediately if you suspect unauthorised use.</li>
          <li>Each account is for <strong>one individual only</strong>. Sharing, selling or transferring your account or login details is not allowed.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'devices',
    title: 'Devices and access limits',
    body: (
      <>
        <p>To protect our content, access is limited per account:</p>
        <ul>
          <li>You may register up to <strong>2 devices</strong>. Only one device can play content at a time.</li>
          <li>Offline downloads are available on <strong>one registered device</strong> and can only be played inside our app. Moving downloads to a new device removes them from the old one.</li>
          <li>We may sign you out of other sessions, or block a device, if we detect activity that breaks these limits.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'courses-payments',
    title: 'Courses, payments and refunds',
    body: (
      <>
        <ul>
          <li>Course prices, duration and what is included are shown on each course page at the time of purchase.</li>
          <li>Payments are processed by our payment partner (Razorpay). We do not store your card or banking details.</li>
          <li>Access is valid for the period stated for your course or subscription (typically 12 months), and includes content added during that period.</li>
          <li>Fees are exclusive of any applicable taxes unless stated otherwise.</li>
          <li>
            Refunds, where available, are handled according to the refund terms shown at the time of purchase. To request a refund, contact us at{' '}
            <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a> with your registered email and payment reference.
          </li>
        </ul>
        <p>We may change course content, schedules, faculty or prices for future purchases. Changes will not reduce what you have already paid for without notice.</p>
      </>
    ),
  },
  {
    id: 'content-ip',
    title: 'Content and intellectual property',
    body: (
      <>
        <p>
          All videos, live classes, notes, PDFs, tests and other materials on the Platform belong to {BRAND.shortName} or its
          faculty and licensors, and are protected by copyright law. You receive a personal, non-transferable, non-exclusive
          licence to use them for your own preparation while your access is active.
        </p>
        <p>You must not:</p>
        <ul>
          <li>Record, screen-capture, download (outside our app&apos;s offline feature), copy or redistribute any content;</li>
          <li>Share, sell, upload or publish our materials on any other website, channel or group;</li>
          <li>Remove or obscure the watermarks shown on videos;</li>
          <li>Use the content to run a coaching service or for any commercial purpose.</li>
        </ul>
        <p>
          Videos carry a visible watermark linked to your account so that leaked content can be traced. Breaking these rules
          may lead to immediate suspension without refund and legal action.
        </p>
      </>
    ),
  },
  {
    id: 'conduct',
    title: 'Acceptable use',
    body: (
      <>
        <p>When using the Platform, including live classes and chat, you agree not to:</p>
        <ul>
          <li>Harass, abuse or threaten faculty, staff or other students, or post offensive or unlawful material;</li>
          <li>Attempt to bypass security, DRM or device limits, or access accounts or data that are not yours;</li>
          <li>Use bots, scrapers or other automated tools to access the Platform;</li>
          <li>Upload viruses or anything that could disrupt the Platform;</li>
          <li>Impersonate any person or misrepresent your affiliation.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'live-classes',
    title: 'Live classes',
    body: (
      <>
        <p>
          Live classes are scheduled in advance, but timings may change because of faculty availability or technical issues; we will
          inform you where possible. Live classes are recorded and made available to enrolled students. By joining, you agree that
          your name and any questions or messages you post may appear in the class and its recording.
        </p>
      </>
    ),
  },
  {
    id: 'no-guarantee',
    title: 'No guarantee of results',
    body: (
      <>
        <p>
          We work hard to provide quality guidance, but selection in UPSC, APSC or any other examination depends on many factors
          outside our control. We do not guarantee any rank, score or selection. Information about examinations, syllabi and
          current affairs is provided for preparation only; always check official notifications from the examining body.
        </p>
      </>
    ),
  },
  {
    id: 'suspension',
    title: 'Suspension and termination',
    body: (
      <>
        <p>
          We may suspend or close your account if you break these Terms, misuse content, or if required by law. You may stop using
          the Platform at any time and ask us to delete your account as described in our <Link href="/privacy">Privacy Policy</Link>.
          Sections on intellectual property, liability and governing law continue to apply after your account ends.
        </p>
      </>
    ),
  },
  {
    id: 'liability',
    title: 'Disclaimers and limitation of liability',
    body: (
      <>
        <p>
          The Platform is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. We do not promise that it will always be
          uninterrupted or error-free. To the extent permitted by law, {BRAND.shortName} is not liable for indirect or consequential
          losses, and our total liability for any claim relating to the Platform is limited to the amount you paid us for the
          course concerned in the 12 months before the claim.
        </p>
      </>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to these terms',
    body: (
      <>
        <p>
          We may update these Terms from time to time. We will change the &ldquo;Last updated&rdquo; date above and, for significant
          changes, notify you by email or on the Platform. Continuing to use the Platform after changes take effect means you accept them.
        </p>
      </>
    ),
  },
  {
    id: 'law',
    title: 'Governing law and disputes',
    body: (
      <>
        <p>
          These Terms are governed by the laws of India. We encourage you to contact us first so we can try to resolve any concern
          informally. Any dispute that cannot be resolved this way will be subject to the exclusive jurisdiction of the courts at
          Guwahati, Assam.
        </p>
      </>
    ),
  },
  {
    id: 'contact',
    title: 'Contact',
    body: (
      <>
        <p>
          {BRAND.name}
          <br />
          Email: <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
          <br />
          Phone: <a href={`tel:${BRAND.phone}`}>{BRAND.phoneDisplay}</a>
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="28 October 2026"
      intro={
        <p>
          Please read these terms carefully. They explain your rights and responsibilities when you learn with {BRAND.shortName},
          including how you may use our classes and study materials.
        </p>
      }
      sections={sections}
    />
  );
}
