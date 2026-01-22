import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  username: string;

  @Column({ nullable: true })
  email: string;

  @Column()
  password: string;

  @Column({ name: 'created_at', type: 'integer', default: () => "(strftime('%s', 'now'))" })
  createdAt: number;

  @Column({ name: 'is_admin', type: 'integer', default: 0 })
  isAdmin: number;
}
