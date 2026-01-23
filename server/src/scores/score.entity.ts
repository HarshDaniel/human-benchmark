import { Entity, Column, PrimaryColumn } from 'typeorm';

@Entity('scores')
export class Score {
    @PrimaryColumn()
    id: string;

    @Column()
    username: string;

    @Column()
    gameId: string;

    @Column({ type: 'integer' })
    score: number;

    @Column({
        type: 'bigint',
        transformer: {
            to: (value: number) => value,
            from: (value: string) => parseInt(value, 10),
        },
    })
    timestamp: number;
}
