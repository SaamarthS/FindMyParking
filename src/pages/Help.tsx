import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { 
  ArrowLeft,
  Mail,
  MessageCircle,
  HelpCircle,
  Send
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const faqs = [
  {
    question: "How do I book a parking spot?",
    answer: "To book a parking spot, go to the Explore page, find a spot near you, tap on it to view details, then select your time slot and confirm your booking. Payment is processed securely before your booking is confirmed."
  },
  {
    question: "Can I cancel my booking?",
    answer: "Yes, you can cancel your booking from the Booking Confirmation page or from your Bookings list. Please note that cancellation policies may vary depending on how close to the start time you cancel."
  },
  {
    question: "How do I become a parking space owner?",
    answer: "Go to your Profile and tap on 'Become Owner'. You'll need to provide your business name and UPI details for receiving payments. Once registered, you can start listing your parking spaces."
  },
  {
    question: "What payment methods are accepted?",
    answer: "We currently support UPI payments for a seamless transaction experience. All payments are processed securely before your booking is confirmed."
  },
  {
    question: "How do I get directions to my booked parking spot?",
    answer: "After booking, go to your Booking Confirmation page and tap the 'Get Directions' button. This will open Google Maps with directions to your parking location."
  },
  {
    question: "What if the parking spot is not available when I arrive?",
    answer: "If you face any issues with your booking, please contact our support team immediately. We'll help resolve the situation and process any necessary refunds."
  },
  {
    question: "How do I add or manage my vehicles?",
    answer: "Go to Profile > My Vehicles to add, edit, or remove vehicles from your account. You can also set a default vehicle for faster booking."
  },
  {
    question: "How does dynamic pricing work?",
    answer: "Parking prices may vary based on demand. When a location has high occupancy, prices may increase slightly. The current price is always displayed before you confirm your booking."
  }
];

export default function Help() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast({
        title: "Please fill all fields",
        variant: "destructive"
      });
      return;
    }

    setSending(true);
    
    // Open email client with pre-filled content
    const mailtoLink = `mailto:samsaamarth@gmail.com?subject=FindMyParking Support - ${encodeURIComponent(name)}&body=${encodeURIComponent(`From: ${name}\nEmail: ${email}\n\nMessage:\n${message}`)}`;
    window.location.href = mailtoLink;
    
    toast({
      title: "Opening email client",
      description: "Please send the email from your mail app."
    });
    
    setSending(false);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <AppLayout>
      <div className="py-4 space-y-6 page-transition">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6 animate-fade-up opacity-0" style={{ animationDelay: '0.1s', animationFillMode: 'forwards' }}>
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => navigate('/profile')}
            className="transition-transform duration-200 hover:scale-110"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-display font-bold">Help & Support</h1>
        </div>

        {/* Quick Contact */}
        <Card className="bg-gradient-to-r from-primary/10 to-secondary/10 border-primary/20 card-hover animate-fade-up opacity-0" style={{ animationDelay: '0.2s', animationFillMode: 'forwards' }}>
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                <Mail className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">Need immediate help?</h3>
                <p className="text-sm text-muted-foreground">Email us at samsaamarth@gmail.com</p>
              </div>
              <a href="mailto:samsaamarth@gmail.com">
                <Button size="sm">
                  <Mail className="w-4 h-4 mr-2" />
                  Email
                </Button>
              </a>
            </div>
          </CardContent>
        </Card>

        {/* FAQs */}
        <Card className="animate-fade-up opacity-0" style={{ animationDelay: '0.3s', animationFillMode: 'forwards' }}>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-primary" />
              Frequently Asked Questions
            </CardTitle>
            <CardDescription>Find answers to common questions</CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {faqs.map((faq, index) => (
                <AccordionItem key={index} value={`item-${index}`} className="transition-colors hover:bg-muted/30">
                  <AccordionTrigger className="text-left hover:text-primary transition-colors">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>

        {/* Contact Form */}
        <Card className="animate-fade-up opacity-0" style={{ animationDelay: '0.4s', animationFillMode: 'forwards' }}>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-primary" />
              Send us a Message
            </CardTitle>
            <CardDescription>We typically respond within 24 hours</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Your Name</Label>
                <Input
                  id="name"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="email">Your Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={255}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  placeholder="Describe your issue or question..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={4}
                  maxLength={1000}
                />
              </div>
              
              <Button type="submit" className="w-full" disabled={sending}>
                <Send className="w-4 h-4 mr-2" />
                {sending ? 'Sending...' : 'Send Message'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
