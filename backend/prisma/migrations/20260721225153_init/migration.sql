-- CreateEnum
CREATE TYPE "TipoMantenimientoEnum" AS ENUM ('PREVENTIVO', 'CORRECTIVO');

-- CreateEnum
CREATE TYPE "ModalidadEnum" AS ENUM ('CONTRATO', 'POST_VENTA');

-- CreateTable
CREATE TABLE "supervisores" (
    "id" SERIAL NOT NULL,
    "nombre_completo" VARCHAR(120) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "supervisores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sedes" (
    "id" SERIAL NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sedes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parametros_sistema" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "precio_dia_supervisor" DECIMAL(10,2) NOT NULL DEFAULT 150.00,
    "dias_elaboracion_informe" INTEGER NOT NULL DEFAULT 3,
    "dias_espera_conformidad" INTEGER NOT NULL DEFAULT 10,
    "dias_contabilidad_facturar" INTEGER NOT NULL DEFAULT 2,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parametros_sistema_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asignaciones" (
    "id" SERIAL NOT NULL,
    "sede_id" INTEGER NOT NULL,
    "supervisor_id" INTEGER NOT NULL,
    "tipo_mantenimiento" "TipoMantenimientoEnum" NOT NULL,
    "modalidad" "ModalidadEnum" NOT NULL,
    "fecha_inicio" DATE NOT NULL,
    "fecha_fin" DATE NOT NULL,
    "estado" VARCHAR(20) NOT NULL DEFAULT 'PROGRAMADO',
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "asignaciones_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sedes_nombre_key" ON "sedes"("nombre");

-- CreateIndex
CREATE INDEX "asignaciones_supervisor_id_fecha_inicio_fecha_fin_idx" ON "asignaciones"("supervisor_id", "fecha_inicio", "fecha_fin");

-- CreateIndex
CREATE INDEX "asignaciones_sede_id_idx" ON "asignaciones"("sede_id");

-- AddForeignKey
ALTER TABLE "asignaciones" ADD CONSTRAINT "asignaciones_sede_id_fkey" FOREIGN KEY ("sede_id") REFERENCES "sedes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asignaciones" ADD CONSTRAINT "asignaciones_supervisor_id_fkey" FOREIGN KEY ("supervisor_id") REFERENCES "supervisores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
