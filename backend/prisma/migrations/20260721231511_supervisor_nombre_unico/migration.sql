/*
  Warnings:

  - A unique constraint covering the columns `[nombre_completo]` on the table `supervisores` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "supervisores_nombre_completo_key" ON "supervisores"("nombre_completo");
