-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "SUPPLIER" (
    "supplier_id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "contact_no" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    
    CONSTRAINT "SUPPLIER_pkey" PRIMARY KEY ("supplier_id")
);

-- CreateTable
CREATE TABLE "USER" (
    "user_id" SERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "contact_no" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Active',

    CONSTRAINT "USER_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "MATERIAL_ORDER" (
    "order_id" SERIAL NOT NULL,
    "order_date" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "created_by" INTEGER NOT NULL,
    "supplier_id" INTEGER NOT NULL,

    CONSTRAINT "MATERIAL_ORDER_pkey" PRIMARY KEY ("order_id")
);

-- CreateTable
CREATE TABLE "RAW_MATERIAL" (
    "material_id" SERIAL NOT NULL,
    "material_name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "RAW_MATERIAL_pkey" PRIMARY KEY ("material_id")
);

-- CreateTable
CREATE TABLE "MATERIAL_ORDER_ITEM" (
    "order_id" INTEGER NOT NULL,
    "material_id" INTEGER NOT NULL,
    "quantity" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "MATERIAL_ORDER_ITEM_pkey" PRIMARY KEY ("order_id","material_id")
);

-- CreateTable
CREATE TABLE "PRODUCT" (
    "product_id" SERIAL NOT NULL,
    "product_name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT,
    "unit" TEXT NOT NULL,

    CONSTRAINT "PRODUCT_pkey" PRIMARY KEY ("product_id")
);

-- CreateTable
CREATE TABLE "PRODUCTION_PLAN" (
    "plan_id" SERIAL NOT NULL,
    "plan_date" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "target_quantity" INTEGER NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "status" TEXT NOT NULL DEFAULT 'Planned',
    "created_by" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,

    CONSTRAINT "PRODUCTION_PLAN_pkey" PRIMARY KEY ("plan_id")
);

-- CreateTable
CREATE TABLE "BATCH" (
    "batch_id" SERIAL NOT NULL,
    "plan_id" INTEGER NOT NULL,
    "batch_number" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "start_date" DATE,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "current_stage" TEXT,

    CONSTRAINT "BATCH_pkey" PRIMARY KEY ("batch_id")
);

-- CreateTable
CREATE TABLE "BATCH_STAGE" (
    "stage_id" SERIAL NOT NULL,
    "batch_id" INTEGER NOT NULL,
    "stage_name" TEXT NOT NULL,
    "start_date" DATE,
    "end_date" DATE,
    "status" TEXT NOT NULL DEFAULT 'Pending',

    CONSTRAINT "BATCH_STAGE_pkey" PRIMARY KEY ("stage_id")
);

-- CreateTable
CREATE TABLE "QC_INSPECTION" (
    "inspection_id" SERIAL NOT NULL,
    "batch_id" INTEGER NOT NULL,
    "result" TEXT NOT NULL,
    "inspected_by" INTEGER NOT NULL,
    "remarks" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Pending',

    CONSTRAINT "QC_INSPECTION_pkey" PRIMARY KEY ("inspection_id")
);

-- CreateTable
CREATE TABLE "REWORK" (
    "rework_id" SERIAL NOT NULL,
    "inspection_id" INTEGER NOT NULL,
    "rework_reason" TEXT NOT NULL,
    "assigned_to" TEXT,
    "start_date" DATE,
    "end_date" DATE,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "remarks" TEXT,

    CONSTRAINT "REWORK_pkey" PRIMARY KEY ("rework_id")
);

-- CreateTable
CREATE TABLE "FINISHED_STOCK" (
    "stock_id" SERIAL NOT NULL,
    "batch_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "inspection_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "date_added" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "location" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Available',

    CONSTRAINT "FINISHED_STOCK_pkey" PRIMARY KEY ("stock_id")
);

-- CreateTable
CREATE TABLE "DISPATCH" (
    "dispatch_id" SERIAL NOT NULL,
    "stock_id" INTEGER NOT NULL,
    "dispatch_date" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "quantity" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "transport_details" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Pending',

    CONSTRAINT "DISPATCH_pkey" PRIMARY KEY ("dispatch_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SUPPLIER_email_key" ON "SUPPLIER"("email");

-- CreateIndex
CREATE UNIQUE INDEX "USER_username_key" ON "USER"("username");

-- CreateIndex
CREATE INDEX "MATERIAL_ORDER_created_by_idx" ON "MATERIAL_ORDER"("created_by");

-- CreateIndex
CREATE INDEX "MATERIAL_ORDER_supplier_id_idx" ON "MATERIAL_ORDER"("supplier_id");

-- CreateIndex
CREATE INDEX "MATERIAL_ORDER_ITEM_material_id_idx" ON "MATERIAL_ORDER_ITEM"("material_id");

-- CreateIndex
CREATE INDEX "PRODUCTION_PLAN_created_by_idx" ON "PRODUCTION_PLAN"("created_by");

-- CreateIndex
CREATE INDEX "PRODUCTION_PLAN_product_id_idx" ON "PRODUCTION_PLAN"("product_id");

-- CreateIndex
CREATE INDEX "BATCH_plan_id_idx" ON "BATCH"("plan_id");

-- CreateIndex
CREATE UNIQUE INDEX "BATCH_plan_id_batch_number_key" ON "BATCH"("plan_id", "batch_number");

-- CreateIndex
CREATE INDEX "BATCH_STAGE_batch_id_idx" ON "BATCH_STAGE"("batch_id");

-- CreateIndex
CREATE INDEX "QC_INSPECTION_batch_id_idx" ON "QC_INSPECTION"("batch_id");

-- CreateIndex
CREATE INDEX "QC_INSPECTION_inspected_by_idx" ON "QC_INSPECTION"("inspected_by");

-- CreateIndex
CREATE INDEX "REWORK_inspection_id_idx" ON "REWORK"("inspection_id");

-- CreateIndex
CREATE INDEX "FINISHED_STOCK_batch_id_idx" ON "FINISHED_STOCK"("batch_id");

-- CreateIndex
CREATE INDEX "FINISHED_STOCK_product_id_idx" ON "FINISHED_STOCK"("product_id");

-- CreateIndex
CREATE INDEX "FINISHED_STOCK_inspection_id_idx" ON "FINISHED_STOCK"("inspection_id");

-- CreateIndex
CREATE INDEX "DISPATCH_stock_id_idx" ON "DISPATCH"("stock_id");

-- AddForeignKey
ALTER TABLE "MATERIAL_ORDER" ADD CONSTRAINT "MATERIAL_ORDER_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "USER"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MATERIAL_ORDER" ADD CONSTRAINT "MATERIAL_ORDER_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "SUPPLIER"("supplier_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MATERIAL_ORDER_ITEM" ADD CONSTRAINT "MATERIAL_ORDER_ITEM_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "MATERIAL_ORDER"("order_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MATERIAL_ORDER_ITEM" ADD CONSTRAINT "MATERIAL_ORDER_ITEM_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "RAW_MATERIAL"("material_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PRODUCTION_PLAN" ADD CONSTRAINT "PRODUCTION_PLAN_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "USER"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PRODUCTION_PLAN" ADD CONSTRAINT "PRODUCTION_PLAN_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "PRODUCT"("product_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BATCH" ADD CONSTRAINT "BATCH_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "PRODUCTION_PLAN"("plan_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BATCH_STAGE" ADD CONSTRAINT "BATCH_STAGE_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "BATCH"("batch_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QC_INSPECTION" ADD CONSTRAINT "QC_INSPECTION_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "BATCH"("batch_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QC_INSPECTION" ADD CONSTRAINT "QC_INSPECTION_inspected_by_fkey" FOREIGN KEY ("inspected_by") REFERENCES "USER"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "REWORK" ADD CONSTRAINT "REWORK_inspection_id_fkey" FOREIGN KEY ("inspection_id") REFERENCES "QC_INSPECTION"("inspection_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FINISHED_STOCK" ADD CONSTRAINT "FINISHED_STOCK_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "BATCH"("batch_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FINISHED_STOCK" ADD CONSTRAINT "FINISHED_STOCK_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "PRODUCT"("product_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FINISHED_STOCK" ADD CONSTRAINT "FINISHED_STOCK_inspection_id_fkey" FOREIGN KEY ("inspection_id") REFERENCES "QC_INSPECTION"("inspection_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DISPATCH" ADD CONSTRAINT "DISPATCH_stock_id_fkey" FOREIGN KEY ("stock_id") REFERENCES "FINISHED_STOCK"("stock_id") ON DELETE RESTRICT ON UPDATE CASCADE;

