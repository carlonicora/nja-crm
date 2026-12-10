import { Injectable } from "@nestjs/common";

@Injectable()
export class ProjectService {
  async countByAccount(_params: { accountId: string }): Promise<number> {
    return 0;
  }
}
