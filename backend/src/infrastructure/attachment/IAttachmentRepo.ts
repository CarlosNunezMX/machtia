import { Attachment } from "@models/attachment";

export interface IAttachmentRepo {
  create(body: Attachment): Promise<Attachment>;
  delete(uuid: string): Promise<void>;
  get(uuid: string): Promise<Attachment>;
}
