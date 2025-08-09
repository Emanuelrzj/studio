
"use client";

import Link from "next/link";
import { Button } from "./ui/button";
import { Twitter, Twitch, Lightbulb } from "lucide-react";
import * as React from "react";
import { useToast } from "@/hooks/use-toast";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "./ui/dialog";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { submitSuggestionAction } from "@/app/actions";

const Logo = () => (
    <Link href="/" className="flex items-center gap-2" aria-label="Volver al inicio">
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="text-primary"
      >
        <path
          d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM10 16.5V7.5L16 12L10 16.5Z"
          fill="currentColor"
        />
      </svg>
      <span className="text-xl font-bold font-headline text-foreground">
        SegundoTiempo
      </span>
    </Link>
  );

const DiscordIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
      <title>Discord</title>
      <path
        d="M20.317 4.3698a19.7913 19.7913 0 00-4.8852-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4463.8163-.6675 1.3168a18.063 18.063 0 00-5.4844 0 18.2962 18.2962 0 00-.6675-1.3168.0741.0741 0 00-.0785-.0371A19.7913 19.7913 0 003.683 4.3698a.0741.0741 0 00-.0371.0785c.1784.9316.4398 2.2443.5186 3.2553a18.662 18.662 0 00-1.6377 3.6645.0741.0741 0 00.0186.0869c.4776.4463.974.8732 1.4994 1.2564a.0741.0741 0 00.0869-.0186c.2898-.316.5502-.6507.785-.9945a.0741.0741 0 00-.0465-.1153 16.4442 16.4442 0 01-1.421-1.2172.0741.0741 0 01.0093-.1059c.0279-.0186.0558-.0371.0837-.0558a14.282 14.282 0 003.3516 2.0224.0741.0741 0 00.0785-.0186c.4181-.2427.8163-.5042 1.1955-.785a.0741.0741 0 00.0869-.0869c-.0186-.0186-.0371-.0371-.0465-.0558-.0186-.0186-.0371-.0371-.0558-.0465l-.0093-.0093a.0741.0741 0 00-.0651-.0186c-.2427.14-.4952.2613-.7477.3753a.0741.0741 0 00-.0558.0651c-.0186.0279-.0279.0651-.0279.0934a12.072 12.072 0 00.9152.9852.0741.0741 0 00.0934.0186c1.1584-.5881 2.2234-1.2868 3.164-2.0995a.0741.0741 0 00.0186-.0869c.14-.3753.28-.7413.4088-1.1165a.0741.0741 0 00-.0465-.0934c-.457-.2238-.9245-.457-1.3828-.6911a.0741.0741 0 00-.0869.0186c-.211.2334-.4181.4776-.6256.712a.0741.0741 0 00-.0186.0785c.0741.3067.14.6227.186.9409a.0741.0741 0 00.0785.0651c.316.0371.6319.0465.9478.0465a15.756 15.756 0 006.5273-1.6663.0741.0741 0 00.0558-.0651c.0371-.2334.0741-.4668.093-.7013a.0741.0741 0 00-.0558-.0785c-.457-.186-.9058-.3753-1.3444-.569a.0741.0741 0 00-.0869.0186c-.211.2334-.4181.4776-.6163.712a.0741.0741 0 00-.0279.0869c.1213.4088.211.8256.279 1.2564a.0741.0741 0 00.0869.0651c.4463.0186.8926.0186 1.3255-.0279a.0741.0741 0 00.0651-.0651c.093-.5294.1673-1.059.2334-1.5885a.0741.0741 0 00-.0186-.0785c-.4776-.5042-.9833-1.0083-1.4994-1.4994a.0741.0741 0 00-.0869-.0186c-.279.3359-.558.672-.8268 1.0177a.0741.0741 0 00.0093.0934c.3659.2898.712.5881 1.0495.8926a.0741.0741 0 00.0934.0093c.316-.1951.6227-.4088.9245-.6319a.0741.0741 0 00.0371-.0785c-.0186-.211-.0465-.4181-.0651-.6256a.0741.0741 0 00-.0785-.0651c-.3847-.0186-.7693-.0186-1.154-.0186a.0741.0741 0 00-.0785-.0465c-.0465.1213-.093.2427-.14.3659a.0741.0741 0 00.0371.0869c.28.14.56.28.84.4181a.0741.0741 0 00.0869.0093c.4869-.2613.9645-.5413 1.421-.8493a.0741.0741 0 00.0465-.0785c.0186-.14.0371-.28.0465-.4181A19.95 19.95 0 0020.3541 8.7a.0741.0741 0 00.0186-.1022C20.4006 7.666 20.3541 6.649 20.317 5.6321a19.4147 19.4147 0 00-2.9032-1.2657.0741.0741 0 00-.0785.0465c-.211.3847-.4274.7693-.647 1.1638a.0741.0741 0 00.0186.0869c.4952.4181.974.8361 1.4402 1.2564a.0741.0741 0 00.093-.0093c.3067-.2613.6041-.5315.8926-.8136a.0741.0741 0 00.0186-.0785 17.6533 17.6533 0 00-.5186-3.2646.0741.0741 0 00-.0371-.0651z"
        fill="currentColor"
      />
    </svg>
  );

const ClientLocaleDate = ({ dateString }: { dateString: string }) => {
    const [localeDate, setLocaleDate] = React.useState('');
    React.useEffect(() => {
        if (dateString) {
            setLocaleDate(new Date(dateString).toLocaleString('es-AR'));
        }
    }, [dateString]);
    return <>{localeDate}</>;
};

export default function Footer() {
  const { profile } = useAuth();
  const [isSuggestionsOpen, setIsSuggestionsOpen] = React.useState(false);
  const [suggestion, setSuggestion] = React.useState('');
  const [currentYear, setCurrentYear] = React.useState<number | null>(null);
  const { toast } = useToast();

  React.useEffect(() => {
    setCurrentYear(new Date().getFullYear());
  }, []);

  const handleSendSuggestion = async (event: React.FormEvent) => {
    event.preventDefault();
    const formData = new FormData();
    formData.append('content', suggestion);
    if (profile) {
        formData.append('userId', profile.uid);
        formData.append('username', profile.username);
    }
    
    const result = await submitSuggestionAction(formData);

    if (result.success) {
      toast({
        title: '¡Gracias!',
        description: 'Hemos recibido tu sugerencia.',
      });
      setSuggestion('');
      setIsSuggestionsOpen(false);
    } else {
        toast({
            variant: 'destructive',
            title: 'Error al enviar',
            description: result.error || 'Ocurrió un error inesperado.',
          });
    }
  };

  return (
    <footer className="border-t border-border/40 mt-12">
      <div className="container py-8">
        <div className="flex flex-col items-center gap-8 text-center md:flex-row md:justify-between">
          <div className="flex flex-col items-center gap-4 md:items-start">
            <Logo />
            <p className="text-sm text-muted-foreground">
              &copy; {currentYear} SegundoTiempo. Todos los derechos reservados.
            </p>
          </div>
          <div className="flex flex-col items-center gap-4 md:items-end">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" asChild>
                  <Link href="https://x.com/AIAnguloTV" aria-label="Twitter" target="_blank" rel="noopener noreferrer">
                      <Twitter className="h-5 w-5" />
                  </Link>
              </Button>
              <Button variant="ghost" size="icon" asChild>
                  <Link href="https://discord.com/invite/twmWmaQvfJ" aria-label="Discord" target="_blank" rel="noopener noreferrer">
                      <DiscordIcon className="h-5 w-5" />
                  </Link>
              </Button>
              <Button variant="ghost" size="icon" asChild>
                  <Link href="https://www.twitch.tv/shishib4n" aria-label="Twitch" target="_blank" rel="noopener noreferrer">
                      <Twitch className="h-5 w-5" />
                  </Link>
              </Button>
            </div>
            <nav className="flex flex-wrap items-center justify-center gap-2 md:gap-4">
              <Button variant="link" size="sm" asChild>
                <Link href="/dmca">DMCA</Link>
              </Button>
              <Button variant="link" size="sm" asChild>
                  <Link href="/privacy">Política de Privacidad</Link>
              </Button>
              <Button variant="link" size="sm" asChild>
                  <Link href="/terms">Términos de Servicio</Link>
              </Button>
              <Dialog open={isSuggestionsOpen} onOpenChange={setIsSuggestionsOpen}>
                <DialogTrigger asChild>
                  <Button variant="link" size="sm">
                    <Lightbulb className="mr-1 h-4 w-4" />
                    Sugerencias
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <form onSubmit={handleSendSuggestion}>
                    <DialogHeader>
                      <DialogTitle>Envíanos tus sugerencias</DialogTitle>
                      <DialogDescription>
                        ¿Tienes alguna idea para mejorar el sitio? ¡Nos encantaría escucharla!
                      </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid w-full gap-1.5">
                        <Label htmlFor="suggestion">Tu sugerencia</Label>
                        <Textarea
                          id="suggestion"
                          name="content"
                          placeholder="Me gustaría que..."
                          value={suggestion}
                          onChange={(e) => setSuggestion(e.target.value)}
                          rows={5}
                          required
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button type="button" variant="secondary" onClick={() => setIsSuggestionsOpen(false)}>
                        Cancelar
                      </Button>
                      <Button type="submit">Enviar sugerencia</Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}
