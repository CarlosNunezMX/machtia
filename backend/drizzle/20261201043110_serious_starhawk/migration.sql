CREATE TABLE "Schedule" (
	"uuid" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"courseUuid" uuid NOT NULL,
	"start" text NOT NULL,
	"end" text NOT NULL,
	"weekdays" text NOT NULL,
	"classroom" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "Attachment" ADD COLUMN "courseUuid" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "Attachment" ADD COLUMN "assignmentUuid" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "Attachment" ALTER COLUMN "submissionUuid" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "Transaction" ALTER COLUMN "type" SET DATA TYPE text USING "type"::text;--> statement-breakpoint
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_courseUuid_Course_uuid_fkey" FOREIGN KEY ("courseUuid") REFERENCES "Course"("uuid") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_assignmentUuid_Assignment_uuid_fkey" FOREIGN KEY ("assignmentUuid") REFERENCES "Assignment"("uuid") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "Schedule" ADD CONSTRAINT "Schedule_courseUuid_Course_uuid_fkey" FOREIGN KEY ("courseUuid") REFERENCES "Course"("uuid") ON DELETE CASCADE;