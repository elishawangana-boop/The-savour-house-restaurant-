import React, { useState } from 'react';
import { CheckCircle2, Loader2, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RestaurantMap } from '../components/RestaurantMap';
import { submitContactMessage } from '../services/firestoreService';

export const ContactPage: React.FC<{ mapQuotaExceeded: boolean }> = ({ mapQuotaExceeded }) => {
  const { settings, showToast } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const whatsappUrl = `https://wa.me/${settings.whatsapp.replace(/[^\d]/g, '')}?text=${encodeURIComponent('Hello The Savour House, I have an inquiry.')}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (message.trim().length < 5) {
      setError('Please enter a message with at least 5 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      showToast('Your message has been received.', 'success');
    } catch {
      setError('Could not send your message right now. Please try WhatsApp or phone.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div className="max-w-2xl space-y-3">
        <p className="text-xs font-medium text-[#8C6B2D]">Contact &amp; Location</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1A1918]">
          Get in Touch
        </h1>
        <p className="text-sm sm:text-base text-[#57514A] leading-relaxed">
          All contact details shown below are editable demonstration entries managed from Restaurant Settings in the Admin Dashboard.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#1A1918]/10 p-6 space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-[#1A1918]">Restaurant Details</h2>
            <ul className="space-y-4 text-sm text-[#3F3A34]">
              <li className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#B85437] mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-[#1A1918]">Address</p>
                  <p className="text-[#57514A]">{settings.address}</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#B85437] mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-[#1A1918]">Phone</p>
                  <a href={`tel:${settings.phone.replace(/\s+/g, '')}`} className="text-[#57514A] hover:text-[#1A1918] tabular-nums">
                    {settings.phone}
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#B85437] mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-[#1A1918]">Email</p>
                  <a href={`mailto:${settings.email}`} className="text-[#57514A] hover:text-[#1A1918]">
                    {settings.email}
                  </a>
                </div>
              </li>
            </ul>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2E6B46] text-white text-sm font-medium hover:bg-[#245638] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Message on WhatsApp
            </a>
          </div>

          <div className="bg-white rounded-2xl border border-[#1A1918]/10 p-6 space-y-3">
            <h2 className="font-serif text-xl font-semibold text-[#1A1918]">Opening Hours</h2>
            <ul className="divide-y divide-[#1A1918]/8 text-sm">
              {settings.openingHours.map((h) => (
                <li key={h.day} className="py-2 flex justify-between gap-4 tabular-nums">
                  <span className="text-[#57514A]">{h.day}</span>
                  <span className="font-medium text-[#1A1918]">
                    {h.closed ? 'Closed' : `${h.open} – ${h.close}`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Contact Form */}
        <div className="bg-white rounded-2xl border border-[#1A1918]/10 p-6 sm:p-8">
          <h2 className="font-serif text-2xl font-semibold text-[#1A1918] mb-5">Send a Message</h2>

          {sent ? (
            <div className="py-12 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-[#2E6B46] mx-auto" />
              <h3 className="font-serif text-2xl text-[#1A1918]">Message Sent</h3>
              <p className="text-sm text-[#57514A]">
                Thank you for reaching out. Our team will respond via email shortly.
              </p>
              <button
                onClick={() => setSent(false)}
                className="px-5 py-2 rounded-lg border border-[#1A1918]/20 text-sm font-medium cursor-pointer"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A453F] mb-1.5">Name</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm focus:border-[#B8924A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A453F] mb-1.5">Email</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm focus:border-[#B8924A] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A453F] mb-1.5">Phone (Optional)</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm tabular-nums focus:border-[#B8924A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A453F] mb-1.5">Subject</label>
                  <input
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Private event, catering, feedback..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm focus:border-[#B8924A] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A453F] mb-1.5">Message</label>
                <textarea
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm focus:border-[#B8924A] focus:outline-none resize-none"
                />
              </div>

              {error && (
                <p className="text-xs text-[#96412A] bg-[#B85437]/10 px-3 py-2 rounded-lg">{error}</p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-[#1A1918] text-[#FAF7F2] text-sm font-medium hover:bg-[#B85437] transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Interactive Google Map */}
      <div className="space-y-3">
        <h2 className="font-serif text-2xl font-semibold text-[#1A1918]">Find Us</h2>
        <RestaurantMap
          lat={settings.lat}
          lng={settings.lng}
          name={settings.name}
          address={settings.address}
          quotaExceeded={mapQuotaExceeded}
        />
      </div>
    </div>
  );
};
