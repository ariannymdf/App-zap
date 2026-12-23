import EncabezadoPrivado from "@/components/EncabezadoPrivado";
import { requerirRol } from "@/lib/auth/guardias";
import { esAlumno } from "@/lib/auth/roles";

export default async function LayoutAlumno({ children }: { children: React.ReactNode }) {
  const usuario = await requerirRol(esAlumno);

  return (
    <>
      <EncabezadoPrivado usuario={usuario} />
      {children}
    </>
  );
}
