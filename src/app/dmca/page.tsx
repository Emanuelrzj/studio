import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ShieldAlert } from "lucide-react";

export default function DmcaPage() {
  return (
    <div className="max-w-4xl mx-auto py-10 space-y-8">
      <Card>
        <CardHeader className="text-center">
          <ShieldAlert className="mx-auto h-12 w-12 text-primary" />
          <CardTitle className="text-4xl font-headline">Política de DMCA</CardTitle>
          <CardDescription>Ley de Derechos de Autor de la Era Digital</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-muted-foreground prose dark:prose-invert">
          <p>
            SegundoTiempo respeta la propiedad intelectual de otros y espera que sus usuarios hagan lo mismo. De acuerdo con la Ley de Derechos de Autor de la Era Digital (DMCA), responderemos rápidamente a las reclamaciones de infracción de derechos de autor cometidas utilizando el servicio de SegundoTiempo que se nos informen.
          </p>
          <h3 className="text-xl font-semibold text-foreground">Procedimiento de Notificación de Infracción</h3>
          <p>
            Si usted es propietario de derechos de autor, o está autorizado para actuar en nombre de uno, o está autorizado para actuar bajo cualquier derecho exclusivo de derechos de autor, por favor informe de las presuntas infracciones de derechos de autor que tengan lugar en o a través de los Sitios completando el siguiente Aviso de presunta infracción de DMCA y entregándolo a nuestro Agente de Derechos de Autor designado.
          </p>
          <p>
            Para presentar una notificación de infracción con nosotros, deberá proporcionar una comunicación por escrito (por correo electrónico) que exponga los elementos especificados a continuación.
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Una firma física o electrónica de una persona autorizada para actuar en nombre del propietario de un derecho exclusivo que presuntamente se ha infringido.</li>
            <li>Identificación de la obra protegida por derechos de autor que se alega que ha sido infringida.</li>
            <li>Identificación del material que se alega que infringe o que es objeto de una actividad infractora y que debe ser eliminado o cuyo acceso debe ser deshabilitado, e información razonablemente suficiente para permitirnos localizar el material.</li>
            <li>Información razonablemente suficiente para permitirnos contactarlo, como una dirección, número de teléfono y, si está disponible, una dirección de correo electrónico.</li>
            <li>Una declaración de que usted cree de buena fe que el uso del material de la manera denunciada no está autorizado por el propietario de los derechos de autor, su agente o la ley.</li>
            <li>Una declaración de que la información en la notificación es precisa y, bajo pena de perjurio, que usted está autorizado para actuar en nombre del propietario de un derecho exclusivo que presuntamente se ha infringido.</li>
          </ul>
          <p>
            Envíe su notificación de infracción a nuestro agente de derechos de autor a: <a href="mailto:dmca@segundotiempo.live" className="text-primary hover:underline">dmca@segundotiempo.live</a>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
