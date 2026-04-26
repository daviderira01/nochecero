import React from "react";
import { useTranslation } from "react-i18next";
import { FileText } from "lucide-react";

export default function Terms() {
  const { i18n } = useTranslation();
  const isES = i18n.language === "es";

  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl prose prose-invert">
      <div className="flex items-center gap-2 mb-6 not-prose">
        <FileText className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold" data-testid="heading-terms">
          {isES ? "Términos de Servicio" : "Terms of Service"}
        </h1>
      </div>
      <p className="text-muted-foreground text-sm mb-6">
        {isES ? "Última actualización: Abril 2026" : "Last updated: April 2026"}
      </p>
      {isES ? (
        <>
          <h2>1. Aceptación de los Términos</h2>
          <p>Al usar NocheCero, aceptas estos términos de servicio. Si no estás de acuerdo, no uses la plataforma.</p>
          <h2>2. Uso Apropiado</h2>
          <p>NocheCero es una plataforma para reportar incidentes de seguridad ciudadana verificables. Está prohibido enviar información falsa, difamatoria, o que ponga en riesgo la integridad de personas.</p>
          <h2>3. Verificación de Información</h2>
          <p>Los reportes son revisados por moderadores. La plataforma no garantiza la exactitud de los reportes ciudadanos.</p>
          <h2>4. Mayoría de Edad</h2>
          <p>El uso de NocheCero está restringido a personas mayores de 18 años.</p>
          <h2>5. Responsabilidad</h2>
          <p>NocheCero no se responsabiliza por las acciones tomadas basadas en los reportes de la plataforma.</p>
        </>
      ) : (
        <>
          <h2>1. Acceptance of Terms</h2>
          <p>By using NocheCero, you accept these terms of service. If you disagree, do not use the platform.</p>
          <h2>2. Appropriate Use</h2>
          <p>NocheCero is a platform for reporting verifiable citizen security incidents. It is prohibited to submit false, defamatory, or information that endangers the integrity of individuals.</p>
          <h2>3. Information Verification</h2>
          <p>Reports are reviewed by moderators. The platform does not guarantee the accuracy of citizen reports.</p>
          <h2>4. Age Requirement</h2>
          <p>Use of NocheCero is restricted to persons 18 years of age or older.</p>
          <h2>5. Liability</h2>
          <p>NocheCero is not responsible for actions taken based on platform reports.</p>
        </>
      )}
    </div>
  );
}
