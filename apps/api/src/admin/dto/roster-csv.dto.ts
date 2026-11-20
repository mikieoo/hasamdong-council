import { IsNotEmpty, IsString } from 'class-validator';

export class RosterCsvDto {
  @IsString({ message: 'CSV 내용이 필요합니다' })
  @IsNotEmpty({ message: 'CSV 내용이 필요합니다' })
  csv!: string;
}
