import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { User } from './User';
import { Bid } from './Bid';

@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column('text')
  description: string;

  @Column({
    type: 'enum',
    enum: ['DELIVERY', 'HOME_REPAIR', 'CLEANING', 'IT_SUPPORT', 'OTHER']
  })
  category: string;

  @Column({
    type: 'enum',
    enum: ['POSTED', 'BIDDING', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
    default: 'POSTED'
  })
  status: string;

  @Column()
  location: string;

  @Column('decimal', { precision: 10, scale: 6, nullable: true })
  latitude: number;

  @Column('decimal', { precision: 10, scale: 6, nullable: true })
  longitude: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  budget: number;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  aiSuggestedPrice: number;

  @Column({ nullable: true })
  deadline: Date;

  @ManyToOne(() => User, (user) => user.tasks)
  client: User;

  @ManyToOne(() => User, (user) => user.assignedTasks, { nullable: true })
  provider: User;

  @OneToMany(() => Bid, (bid) => bid.task)
  bids: Bid[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // AI Matching Score (calculated by AI service)
  @Column('decimal', { precision: 5, scale: 2, nullable: true })
  matchingScore: number;
}