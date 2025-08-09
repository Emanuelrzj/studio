import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Lock } from "lucide-react";

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto py-10 space-y-8">
      <Card>
        <CardHeader className="text-center">
          <Lock className="mx-auto h-12 w-12 text-primary" />
          <CardTitle className="text-4xl font-headline">Política de Privacidad</CardTitle>
          <CardDescription>Última actualización: 1 de Julio de 2024</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-muted-foreground prose dark:prose-invert">
          <p>
            Bienvenido a SegundoTiempo. Tu privacidad es importante para nosotros. Esta Política de Privacidad explica cómo recopilamos, usamos, divulgamos y salvaguardamos tu información cuando visitas nuestro sitio web.
          </p>
          <h3 className="text-xl font-semibold text-foreground">Recopilación de Información</h3>
          <p>
            Recopilamos información sobre ti de varias maneras. La información que podemos recopilar en el Sitio incluye:
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong>Datos Personales:</strong> Información de identificación personal, como tu nombre, dirección de correo electrónico y nombre de usuario, que nos proporcionas voluntariamente cuando te registras en el Sitio o eliges participar en diversas actividades relacionadas con el Sitio, como chats en línea y foros de mensajes.</li>
            <li><strong>Datos Derivados:</strong> Información que nuestros servidores recopilan automáticamente cuando accedes al Sitio, como tu dirección IP, tu tipo de navegador, tu sistema operativo, tus tiempos de acceso y las páginas que has visto directamente antes y después de acceder al Sitio.</li>
          </ul>

          <h3 className="text-xl font-semibold text-foreground">Uso de tu Información</h3>
          <p>
            Tener información precisa sobre ti nos permite ofrecerte una experiencia fluida, eficiente y personalizada. Específicamente, podemos usar la información recopilada sobre ti a través del Sitio para:
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Crear y gestionar tu cuenta.</li>
            <li>Enviarte un correo electrónico sobre tu cuenta o pedido.</li>
            <li>Permitir la comunicación entre usuarios.</li>
            <li>Gestionar compras, pedidos, pagos y otras transacciones relacionadas con el Sitio.</li>
            <li>Aumentar la eficiencia y el funcionamiento del Sitio.</li>
          </ul>

          <h3 className="text-xl font-semibold text-foreground">Seguridad de tu Información</h3>
          <p>
            Utilizamos medidas de seguridad administrativas, técnicas y físicas para ayudar a proteger tu información personal. Si bien hemos tomado medidas razonables para proteger la información personal que nos proporcionas, ten en cuenta que a pesar de nuestros esfuerzos, ninguna medida de seguridad es perfecta o impenetrable, y no se puede garantizar ningún método de transmisión de datos contra ninguna interceptación u otro tipo de uso indebido.
          </p>
          
          <h3 className="text-xl font-semibold text-foreground">Contacto</h3>
          <p>
            Si tienes preguntas o comentarios sobre esta Política de Privacidad, contáctanos en: <a href="mailto:privacy@segundotiempo.live" className="text-primary hover:underline">privacy@segundotiempo.live</a>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
