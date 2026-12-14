import { Controller, Get } from '@nestjs/common';
import { MembershipRequestsService } from './membership-requests.service';

@Controller('institutions')
export class PublicInstitutionsController {
  constructor(
    private readonly membershipRequestsService: MembershipRequestsService,
  ) {}

  @Get('public')
  async listPublicInstitutions() {
    const institutions =
      await this.membershipRequestsService.listPublicActiveInstitutions();
    return { institutions };
  }
}
