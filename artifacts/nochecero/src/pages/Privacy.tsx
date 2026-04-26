import React from "react";
import { useTranslation } from "react-i18next";
import { Shield } from "lucide-react";

export default function Privacy() {
  const { i18n } = useTranslation();
  const isES = i18n.language === "es";

  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl prose prose-invert">
      <div className="flex items-center gap-2 mb-6 not-prose">
        <Shield className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold" data-testid="heading-privacy">
          {isES ? "Política de Privacidad" : "Privacy Policy"}
        </h1>
      </div>
      <p className="text-muted-foreground text-sm mb-6">
        {isES ? "Última actualización: Abril 2026" : "Last updated: April 2026"}
      </p>
      {isES ? (
        <>
          <h2>1. Información que recopilamos</h2>
          <p>NocheCero recopila únicamente la información necesaria para operar la plataforma de reportes ciudadanos. Esto incluye datos opcionales de perfil de usuario, coordenadas geográficas de reportes, y descripción de incidentes.</p>
          <h2>2. Uso de la información</h2>
          <p>La información recopilada se utiliza exclusivamente para visualizar reportes en el mapa, generar estadísticas agregadas, y moderar contenido inapropiado.</p>
          <h2>3. Datos anónimos</h2>
          <p>Los usuarios pueden reportar incidentes de forma completamente anónima. No se requiere cuenta para enviar reportes básicos.</p>
          <h2>4. Seguridad</h2>
          <p>Implementamos medidas técnicas y organizativas para proteger la información de los usuarios, incluyendo cifrado en tránsito y en reposo.</p>
          <h2>5. Contacto</h2>
          <p>Para consultas sobre privacidad, escríbenos a: privacidad@nochecero.com</p>
        </>
      ) : (
        <>
          <h2>1. Information We Collect</h2>
          <p>NocheCero collects only the information necessary to operate the citizen reporting platform. This includes optional user profile data, geographic coordinates of reports, and incident descriptions.</p>
          <h2>2. Use of Information</h2>
          <p>The collected information is used exclusively to display reports on the map, generate aggregate statistics, and moderate inappropriate content.</p>
          <h2>3. Anonymous Reports</h2>
          <p>Users can report incidents completely anonymously. No account is required to submit basic reports.</p>
          <h2>4. Security</h2>
          <p>We implement technical and organizational measures to protect user information, including encryption in transit and at rest.</p>
          <h2>5. Contact</h2>
          <p>For privacy inquiries, write to: privacy@nochecero.com</p>
        </>
      )}
    </div>
  );
}
