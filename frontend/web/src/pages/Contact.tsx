import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { WHATSAPP_DISPLAY, type ServiceId } from '../data/services';
import BookingWidget from '../components/BookingWidget';
import OfficeMap from '../components/OfficeMap';
import PageHeader from './PageHeader';
import { WhatsAppButton } from '../components/WhatsApp';
import ContactCards from '../components/ContactCards';

const SERVICES: ServiceId[] = ['flights', 'hotels', 'homestays', 'packages', 'cars', 'tours'];

export default function Contact() {
  const [params] = useSearchParams();
  const s = params.get('service') as ServiceId | null;
  useEffect(() => { document.title = 'Contact Us · Mountain Planet Nepal'; }, []);
  return (
    <div className="pb-8">
      <PageHeader eyebrow="Contact us" title="Let’s plan" accent="your journey together." tone="bg-sage" img="/img/kathmandu.jpg"
        text="Message us on WhatsApp for the quickest reply, or email us the details of your trip. Our team is based in Kathmandu.">
        <div className="mt-8 flex flex-wrap gap-3">
          <WhatsAppButton message="Hello Mountain Planet Nepal, I would like to plan a trip." label={`WhatsApp ${WHATSAPP_DISPLAY}`} />
          <Link to="/faq" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-semibold text-ink transition hover:text-forest-deep">Read our FAQs <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </PageHeader>

      <section className="mx-auto mt-14 max-w-7xl px-5 sm:px-6">
        <ContactCards />
      </section>

      <section className="mx-auto mt-16 max-w-7xl px-5 sm:px-6">
        <h2 className="font-display text-3xl font-semibold text-ink sm:text-4xl">Send a quick enquiry</h2>
        <p className="mt-2 text-muted">Pick a service, add your details and send it to us on WhatsApp or by email.</p>
      </section>
      <BookingWidget initial={s && SERVICES.includes(s) ? s : 'packages'} overlap={false} portal />

      <section className="mx-auto mt-16 max-w-7xl px-5 sm:px-6">
        <h2 className="mb-5 font-display text-3xl font-semibold text-ink">Find our office</h2>
        <OfficeMap />
      </section>
    </div>
  );
}
