import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Calendar, MessageCircle, CheckCircle } from 'lucide-react';

const Consultation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '+1',
    description: '',
  });
  const [phoneError, setPhoneError] = useState('');

  const handleOpenModal = () => {
    setIsOpen(true);
    setIsSubmitted(false);
    setFormData({ name: '', phone: '+1', description: '' });
    setPhoneError('');
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    // Ensure it always starts with +1 (US)
    if (!value.startsWith('+1')) {
      value = '+1';
    }
    // Only allow digits after +1, max 10 (US number)
    const afterPrefix = value.slice(2).replace(/\D/g, '').slice(0, 10);
    setFormData({ ...formData, phone: '+1' + afterPrefix });
    setPhoneError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validate phone (US number: exactly 10 digits after +1)
    const phoneDigits = formData.phone.slice(2);
    if (!/^\d{10}$/.test(phoneDigits)) {
      setPhoneError('Please enter a valid phone number');
      return;
    }

    const errorAlertMessage =
      'An error occurred while sending your request. Please try again.';

    fetch(`${import.meta.env.PUBLIC_BACKEND_URL}/request_consultation`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: formData.name,
        phone: formData.phone,
        message: formData.description,
      }),
    })
      .then(response => {
        if (response.ok) {
          setIsSubmitted(true);
        } else {
          alert(errorAlertMessage);
        }
      })
      .catch(() => {
        alert(errorAlertMessage);
      });
  };

  return (
    <section
      id="consultation"
      className="py-8 px-4 sm:px-6 lg:px-8 bg-background"
    >
      <div className="container mx-auto max-w-4xl text-center">
        <div className="bg-gradient-card rounded-3xl p-10 md:p-16 shadow-soft">
          <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <MessageCircle className="h-10 w-10 text-primary" />
          </div>

          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
            If you have any further questions
          </h2>

          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            You can book a consultation and ask any questions you have. I will
            be happy to help you understand the specifics of your child's speech
            development.
          </p>

          <Button
            variant="hero"
            size="xl"
            className="group text-lg px-6 py-[10px] flex items-center justify-center gap-2 flex-wrap mx-auto h-auto min-h-[3.5rem]"
            onClick={handleOpenModal}
          >
            <Calendar className="mr-2 h-5 w-5 flex-shrink-0" />
            <span className="whitespace-normal text-center block">
              Book a consultation
            </span>
          </Button>
        </div>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md">
          {!isSubmitted ? (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl text-center">
                  Book a consultation
                </DialogTitle>
                <DialogDescription className="text-center">
                  Fill out the form and I will get back to you shortly
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Your name</Label>
                  <Input
                    id="name"
                    placeholder="Enter your name"
                    value={formData.name}
                    onChange={e =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">
                    Phone number <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+1XXXXXXXXXX"
                    value={formData.phone}
                    onChange={handlePhoneChange}
                    className={phoneError ? 'border-destructive' : ''}
                  />
                  {phoneError && (
                    <p className="text-sm text-destructive">{phoneError}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">
                    Tell me how old your child is and what concerns you about
                    their speech:
                  </Label>
                  <Textarea
                    id="description"
                    placeholder="For example: my child is 2 years old and is not talking yet..."
                    rows={4}
                    value={formData.description}
                    onChange={e =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                  />
                </div>

                <Button type="submit" variant="hero" className="w-full mt-6">
                  Send consultation request
                </Button>
              </form>
            </>
          ) : (
            <div className="py-8 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">
                Your consultation request has been sent!
              </h3>
              <p className="text-muted-foreground">
                I will get in touch with you shortly!
              </p>
              <Button
                variant="outline"
                className="mt-6"
                onClick={() => setIsOpen(false)}
              >
                Close
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default Consultation;
