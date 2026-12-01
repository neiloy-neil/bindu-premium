import type { Metadata } from "next"
import { getContactInfo } from "@/lib/contactInfo"
import Link from "next/link"
import { Phone, Mail, MessageSquare, MapPin } from "lucide-react"
import ContactForm from "@/components/store/ContactForm"

export const metadata: Metadata = {
  title: "Contact Us | Bindu Premium",
  description: "Questions about an order, sizing, styling or wholesale? Send Bindu Premium a message and our team will reply.",
}

export default async function ContactPage() {
  const contact = await getContactInfo()
  return (
    <div className="bg-bindu-light-grey min-h-screen pb-32">
      {/* Header */}
      <section className="pt-32 pb-16 px-4 text-center">
        <h1 className="text-4xl md:text-6xl font-heading font-bold text-bindu-navy uppercase tracking-tight mb-4">
          Contact Us
        </h1>
        <p className="text-bindu-text-muted text-lg max-w-2xl mx-auto">
          We are here to assist you with orders, sizing, styling, and general inquiries.
        </p>
      </section>

      <section className="max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          
          {/* Contact Info */}
          <div className="space-y-12">
            <div>
              <h2 className="text-2xl font-heading font-bold text-bindu-navy uppercase tracking-tight mb-8">
                Get In Touch
              </h2>
              <div className="space-y-8">
                <div className="flex items-start gap-4">
                  <Phone className="w-6 h-6 text-bindu-orange mt-1" />
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-widest text-bindu-navy mb-1">Phone Support</h3>
                    <p className="text-bindu-text-muted mb-1">{contact.phone}</p>
                    <p className="text-xs text-bindu-text-muted">Saturday - Thursday, 10am - 6pm</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <Mail className="w-6 h-6 text-bindu-orange mt-1" />
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-widest text-bindu-navy mb-1">Email</h3>
                    <p className="text-bindu-text-muted mb-1">{contact.email}</p>
                    <p className="text-xs text-bindu-text-muted">We aim to reply within 24 hours.</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <MessageSquare className="w-6 h-6 text-bindu-orange mt-1" />
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-widest text-bindu-navy mb-1">WhatsApp</h3>
                    <p className="text-bindu-text-muted mb-2">{contact.phone}</p>
                    <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer" className="text-xs font-bold uppercase tracking-widest text-bindu-orange hover:text-bindu-navy transition-colors">
                      Message Us Now
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-8 border-t border-bindu-border-grey">
              <h2 className="text-2xl font-heading font-bold text-bindu-navy uppercase tracking-tight mb-6">
                Visit Us
              </h2>
              <div className="flex items-start gap-4">
                <MapPin className="w-6 h-6 text-bindu-navy mt-1" />
                <div>
                  <p className="text-bindu-text-muted leading-relaxed">
                    Wholesale outlets in Dhaka<br />
                    Aziz Super Market, Shahbag<br />
                    City Plaza, Fulbaria
                  </p>
                  <p className="text-bindu-text-muted leading-relaxed mt-3">
                    Retail outlets in Sylhet, Cox&apos;s Bazar (including Teknaf), Jessore, Noakhali, Barishal and Narayanganj (Mograpara, Sonargaon).
                  </p>
                  <Link href="/stores" className="inline-block mt-4 text-xs font-bold uppercase tracking-widest text-bindu-navy hover:text-bindu-orange transition-colors">
                    View All Outlets
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="bg-white p-8 md:p-12 border border-bindu-border-grey">
            <h2 className="text-2xl font-heading font-bold text-bindu-navy uppercase tracking-tight mb-8">
              Send a Message
            </h2>
            
            <ContactForm />
          </div>
          
        </div>
      </section>
    </div>
  )
}
