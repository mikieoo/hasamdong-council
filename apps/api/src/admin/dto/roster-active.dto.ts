import { IsBoolean } from 'class-validator';

export class RosterActiveDto {
  @IsBoolean({ message: 'active 는 true/false 여야 합니다' })
  active!: boolean;
}
