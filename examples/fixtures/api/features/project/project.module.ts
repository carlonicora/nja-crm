import { Module } from "@nestjs/common";
import { ProjectMemberGuard } from "./guards/project-member.guard";
import { ProjectService } from "./services/project.service";

@Module({ providers: [ProjectService, ProjectMemberGuard], exports: [ProjectService, ProjectMemberGuard] })
export class ProjectModule {}
