import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FileText } from "lucide-react";

export default function TermsOfServicePage() {
  return (
    <div className="max-w-4xl mx-auto py-10 space-y-8">
      <Card>
        <CardHeader className="text-center">
          <FileText className="mx-auto h-12 w-12 text-primary" />
          <CardTitle className="text-4xl font-headline">Términos de Servicio</CardTitle>
          <CardDescription>Última actualización: 1 de Julio de 2024</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-muted-foreground prose dark:prose-invert">
          <h3 className="text-xl font-semibold text-foreground">1. Aceptación de los Términos</h3>
          <p>
            Al acceder o utilizar nuestro servicio ("Servicio"), operado por SegundoTiempo, aceptas estar sujeto a estos Términos de Servicio ("Términos"). Si no estás de acuerdo con alguna parte de los términos, no puedes acceder al Servicio.
          </p>

          <h3 className="text-xl font-semibold text-foreground">2. Cuentas</h3>
          <p>
            Cuando creas una cuenta con nosotros, debes proporcionarnos información que sea precisa, completa y actual en todo momento. El incumplimiento de esto constituye una violación de los Términos, que puede resultar en la terminación inmediata de tu cuenta en nuestro Servicio.
          </p>
          <p>
            Eres responsable de salvaguardar la contraseña que utilizas para acceder al Servicio y de cualquier actividad o acción bajo tu contraseña, ya sea que tu contraseña esté con nuestro Servicio o con un servicio de terceros.
          </p>

          <h3 className="text-xl font-semibold text-foreground">3. Contenido del Usuario</h3>
          <p>
            Nuestro Servicio te permite publicar, enlazar, almacenar, compartir y de otra manera poner a disposición cierta información, texto, gráficos, videos u otro material ("Contenido"). Eres responsable del Contenido que publicas en el Servicio, incluida su legalidad, fiabilidad y adecuación.
          </p>
          <p>
            Al publicar Contenido en el Servicio, nos otorgas el derecho y la licencia para usar, modificar, ejecutar públicamente, mostrar públicamente, reproducir y distribuir dicho Contenido en y a través del Servicio.
          </p>
          
          <h3 className="text-xl font-semibold text-foreground">4. Conducta Prohibida</h3>
          <p>
            No debes utilizar el Servicio para ningún propósito ilegal o no autorizado. Aceptas cumplir con todas las leyes, normas y reglamentos (por ejemplo, federales, estatales, locales y provinciales) aplicables a tu uso del Servicio y tu Contenido.
          </p>

          <h3 className="text-xl font-semibold text-foreground">5. Terminación</h3>
          <p>
            Podemos terminar o suspender tu cuenta inmediatamente, sin previo aviso ni responsabilidad, por cualquier motivo, incluido, entre otros, si incumples los Términos.
          </p>

          <h3 className="text-xl font-semibold text-foreground">6. Cambios</h3>
          <p>
            Nos reservamos el derecho, a nuestra sola discreción, de modificar o reemplazar estos Términos en cualquier momento.
          </p>
          
          <h3 className="text-xl font-semibold text-foreground">Contacto</h3>
          <p>
            Si tienes alguna pregunta sobre estos Términos, por favor contáctanos en: <a href="mailto:legal@segundotiempo.live" className="text-primary hover:underline">legal@segundotiempo.live</a>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
