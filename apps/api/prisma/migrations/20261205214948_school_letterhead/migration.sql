-- CreateTable
CREATE TABLE "school_letterheads" (
    "school_id" UUID NOT NULL,
    "parent_agency" TEXT,
    "department" TEXT,
    "school_name" TEXT,
    "accreditation" TEXT,
    "address" TEXT,
    "postal_code" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "website" TEXT,
    "left_logo_url" TEXT,
    "right_logo_url" TEXT,
    "sign_city" TEXT,
    "principal_name" TEXT,
    "principal_nip" TEXT,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "school_letterheads_pkey" PRIMARY KEY ("school_id")
);

-- AddForeignKey
ALTER TABLE "school_letterheads" ADD CONSTRAINT "school_letterheads_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;
