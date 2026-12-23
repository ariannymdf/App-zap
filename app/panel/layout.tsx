import EncabezadoPrivado from "@/components/EncabezadoPrivado";
import { requerirRol } from "@/lib/auth/guardias";
import { esEquipo } from "@/lib/auth/roles";

export default async function LayoutPanel({ children }: { children: React.ReactNode }) {
  const usuario = await requerirRol(esEquipo);

  return (
    <>
      <EncabezadoPrivado usuario={usuario} />
      {children}
    </>
  );
}
