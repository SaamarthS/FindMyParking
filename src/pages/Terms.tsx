import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, FileText, Shield } from 'lucide-react';

export default function Terms() {
  const navigate = useNavigate();

  return (
    <AppLayout>
      <div className="py-4 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => navigate('/profile')}
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-display font-bold">Terms & Privacy</h1>
        </div>

        <Tabs defaultValue="terms" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="terms" className="gap-2">
              <FileText className="w-4 h-4" />
              Terms of Service
            </TabsTrigger>
            <TabsTrigger value="privacy" className="gap-2">
              <Shield className="w-4 h-4" />
              Privacy Policy
            </TabsTrigger>
          </TabsList>

          {/* Terms of Service */}
          <TabsContent value="terms">
            <Card>
              <CardHeader>
                <CardTitle>Terms of Service</CardTitle>
                <p className="text-sm text-muted-foreground">Last updated: December 2024</p>
              </CardHeader>
              <CardContent className="space-y-6 text-sm">
                <section>
                  <h3 className="font-semibold text-base mb-2">1. Acceptance of Terms</h3>
                  <p className="text-muted-foreground">
                    By accessing or using FindMyParking, you agree to be bound by these Terms of Service. 
                    If you do not agree to these terms, please do not use our services.
                  </p>
                </section>

                <Separator />

                <section>
                  <h3 className="font-semibold text-base mb-2">2. Description of Service</h3>
                  <p className="text-muted-foreground">
                    FindMyParking is a platform that connects drivers seeking parking spaces with 
                    parking space owners. We facilitate bookings but are not responsible for the 
                    actual parking spaces or their conditions.
                  </p>
                </section>

                <Separator />

                <section>
                  <h3 className="font-semibold text-base mb-2">3. User Accounts</h3>
                  <p className="text-muted-foreground mb-2">
                    You are responsible for maintaining the confidentiality of your account credentials. 
                    You agree to:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                    <li>Provide accurate and complete information</li>
                    <li>Keep your account information updated</li>
                    <li>Notify us immediately of any unauthorized access</li>
                    <li>Be responsible for all activities under your account</li>
                  </ul>
                </section>

                <Separator />

                <section>
                  <h3 className="font-semibold text-base mb-2">4. Booking & Payments</h3>
                  <p className="text-muted-foreground mb-2">
                    When you make a booking:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                    <li>Payment is required at the time of booking</li>
                    <li>Prices may vary based on demand (dynamic pricing)</li>
                    <li>Cancellation policies apply as stated during booking</li>
                    <li>Refunds are processed according to our refund policy</li>
                  </ul>
                </section>

                <Separator />

                <section>
                  <h3 className="font-semibold text-base mb-2">5. Parking Space Owners</h3>
                  <p className="text-muted-foreground mb-2">
                    If you list a parking space, you agree to:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                    <li>Provide accurate information about your parking space</li>
                    <li>Ensure the space is available during booked times</li>
                    <li>Maintain safe and accessible conditions</li>
                    <li>Comply with all local laws and regulations</li>
                  </ul>
                </section>

                <Separator />

                <section>
                  <h3 className="font-semibold text-base mb-2">6. Prohibited Activities</h3>
                  <p className="text-muted-foreground mb-2">
                    Users may not:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                    <li>Use the service for illegal purposes</li>
                    <li>Provide false or misleading information</li>
                    <li>Interfere with the proper functioning of the platform</li>
                    <li>Attempt to gain unauthorized access to other accounts</li>
                  </ul>
                </section>

                <Separator />

                <section>
                  <h3 className="font-semibold text-base mb-2">7. Limitation of Liability</h3>
                  <p className="text-muted-foreground">
                    FindMyParking is not liable for any damages arising from the use of parking spaces, 
                    including but not limited to vehicle damage, theft, or personal injury. Users park 
                    at their own risk.
                  </p>
                </section>

                <Separator />

                <section>
                  <h3 className="font-semibold text-base mb-2">8. Changes to Terms</h3>
                  <p className="text-muted-foreground">
                    We reserve the right to modify these terms at any time. Continued use of the 
                    service after changes constitutes acceptance of the new terms.
                  </p>
                </section>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Privacy Policy */}
          <TabsContent value="privacy">
            <Card>
              <CardHeader>
                <CardTitle>Privacy Policy</CardTitle>
                <p className="text-sm text-muted-foreground">Last updated: December 2024</p>
              </CardHeader>
              <CardContent className="space-y-6 text-sm">
                <section>
                  <h3 className="font-semibold text-base mb-2">1. Information We Collect</h3>
                  <p className="text-muted-foreground mb-2">
                    We collect the following types of information:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                    <li><strong>Account Information:</strong> Name, email, phone number</li>
                    <li><strong>Vehicle Information:</strong> Registration numbers, vehicle type</li>
                    <li><strong>Location Data:</strong> To show nearby parking spots</li>
                    <li><strong>Payment Information:</strong> UPI details for transactions</li>
                    <li><strong>Usage Data:</strong> App interactions and preferences</li>
                  </ul>
                </section>

                <Separator />

                <section>
                  <h3 className="font-semibold text-base mb-2">2. How We Use Your Information</h3>
                  <p className="text-muted-foreground mb-2">
                    Your information is used to:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                    <li>Facilitate parking bookings and payments</li>
                    <li>Show relevant parking options near you</li>
                    <li>Send booking confirmations and updates</li>
                    <li>Improve our services and user experience</li>
                    <li>Communicate important service updates</li>
                  </ul>
                </section>

                <Separator />

                <section>
                  <h3 className="font-semibold text-base mb-2">3. Information Sharing</h3>
                  <p className="text-muted-foreground mb-2">
                    We may share your information with:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                    <li>Parking space owners (limited booking details)</li>
                    <li>Payment processors for transaction handling</li>
                    <li>Service providers who assist our operations</li>
                    <li>Legal authorities when required by law</li>
                  </ul>
                </section>

                <Separator />

                <section>
                  <h3 className="font-semibold text-base mb-2">4. Data Security</h3>
                  <p className="text-muted-foreground">
                    We implement industry-standard security measures to protect your personal 
                    information. This includes encryption, secure servers, and regular security 
                    audits. However, no method of transmission over the internet is 100% secure.
                  </p>
                </section>

                <Separator />

                <section>
                  <h3 className="font-semibold text-base mb-2">5. Your Rights</h3>
                  <p className="text-muted-foreground mb-2">
                    You have the right to:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                    <li>Access your personal data</li>
                    <li>Correct inaccurate information</li>
                    <li>Request deletion of your data</li>
                    <li>Opt-out of marketing communications</li>
                    <li>Export your data in a portable format</li>
                  </ul>
                </section>

                <Separator />

                <section>
                  <h3 className="font-semibold text-base mb-2">6. Cookies & Tracking</h3>
                  <p className="text-muted-foreground">
                    We use cookies and similar technologies to enhance your experience, 
                    analyze usage patterns, and personalize content. You can manage cookie 
                    preferences through your browser settings.
                  </p>
                </section>

                <Separator />

                <section>
                  <h3 className="font-semibold text-base mb-2">7. Data Retention</h3>
                  <p className="text-muted-foreground">
                    We retain your personal information for as long as your account is active 
                    or as needed to provide services. You may request account deletion at any 
                    time through the Settings page.
                  </p>
                </section>

                <Separator />

                <section>
                  <h3 className="font-semibold text-base mb-2">8. Contact Us</h3>
                  <p className="text-muted-foreground">
                    For privacy-related inquiries, please contact us at{' '}
                    <a href="mailto:samsaamarth@gmail.com" className="text-primary hover:underline">
                      samsaamarth@gmail.com
                    </a>
                  </p>
                </section>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
