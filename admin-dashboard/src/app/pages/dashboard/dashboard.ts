import { Component, OnInit, OnDestroy, ElementRef, ViewChild, EventEmitter, Output, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { AuthService } from '../../services/auth.service';
import type { Stats } from '../../models/models';

Chart.register(...registerables);

const GAME_CONFIG: Record<string, { name: string; color: string; unit: string; lowerIsBetter: boolean }> = {
  reaction: { name: 'Reaction Time', color: '#f59e0b', unit: 'ms', lowerIsBetter: true },
  memory: { name: 'Memory Test', color: '#3b82f6', unit: 'levels', lowerIsBetter: false },
  visual: { name: 'Visual Memory', color: '#8b5cf6', unit: 'levels', lowerIsBetter: false },
  typing: { name: 'Typing Test', color: '#10b981', unit: 'WPM', lowerIsBetter: false },
  chimp: { name: 'Chimp Test', color: '#ec4899', unit: 'levels', lowerIsBetter: false },
};

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class DashboardComponent implements OnInit, OnDestroy {
  @Output() navigate = new EventEmitter<string>();
  @Output() logout = new EventEmitter<void>();

  @ViewChild('activityChart') activityChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('popularityChart') popularityChartRef!: ElementRef<HTMLCanvasElement>;

  stats: Stats | null = null;
  loading = true;
  error = '';

  private activityChart?: Chart;
  private popularityChart?: Chart;

  gameConfig = GAME_CONFIG;

  constructor(public authService: AuthService, private cdr: ChangeDetectorRef) { }

  getGameName(gameId: string): string {
    return GAME_CONFIG[gameId]?.name || gameId;
  }

  getGameColor(gameId: string): string {
    return GAME_CONFIG[gameId]?.color || '#94a3b8';
  }

  getGameUnit(gameId: string): string {
    return GAME_CONFIG[gameId]?.unit || '';
  }

  isLowerBetter(gameId: string): boolean {
    return GAME_CONFIG[gameId]?.lowerIsBetter ?? false;
  }

  ngOnInit() {
    this.loadStats();
  }

  ngOnDestroy() {
    this.activityChart?.destroy();
    this.popularityChart?.destroy();
  }

  async loadStats() {
    try {
      const response = await this.authService.api<Stats>('/admin/stats');
      if (response.status === 401 || response.status === 403) {
        this.logout.emit();
        return;
      }
      if (response.ok && response.data) {
        this.stats = response.data;
        setTimeout(() => this.initCharts(), 0);
      } else {
        this.error = 'Failed to load stats';
      }
    } catch {
      this.error = 'Cannot connect to server';
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  private initCharts() {
    if (!this.stats || !this.activityChartRef?.nativeElement || !this.popularityChartRef?.nativeElement) return;

    this.activityChart?.destroy();
    this.popularityChart?.destroy();

    const dates = [
      ...new Set([
        ...(this.stats.dailyRegistrations || []).map((d) => d.date),
        ...(this.stats.dailyScores || []).map((d) => d.date),
      ]),
    ].sort();

    const registrationsData = dates.map(
      (date) => (this.stats!.dailyRegistrations || []).find((d) => d.date === date)?.count || 0
    );
    const scoresData = dates.map(
      (date) => (this.stats!.dailyScores || []).find((d) => d.date === date)?.count || 0
    );

    const activityConfig: ChartConfiguration = {
      type: 'line',
      data: {
        labels: dates.map((d) =>
          new Date(d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
        ),
        datasets: [
          {
            label: 'New Users',
            data: registrationsData,
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            tension: 0.4,
            fill: true,
          },
          {
            label: 'Scores Submitted',
            data: scoresData,
            borderColor: '#8b5cf6',
            backgroundColor: 'rgba(139, 92, 246, 0.1)',
            tension: 0.4,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#94a3b8' } },
          title: { display: true, text: 'Activity (Last 7 Days)', color: '#fff' },
        },
        scales: {
          y: { beginAtZero: true, grid: { color: '#334155' }, ticks: { color: '#94a3b8' } },
          x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
        },
      },
    };

    this.activityChart = new Chart(this.activityChartRef.nativeElement, activityConfig);

    const gameLabels = (this.stats.gamePopularity || []).map((g) => this.getGameName(g.gameId));
    const gameCounts = (this.stats.gamePopularity || []).map((g) => g.count);
    const gameColors = (this.stats.gamePopularity || []).map((g) => this.getGameColor(g.gameId));

    const popularityConfig: ChartConfiguration = {
      type: 'doughnut',
      data: {
        labels: gameLabels,
        datasets: [
          {
            data: gameCounts,
            backgroundColor: gameColors,
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'right', labels: { color: '#94a3b8' } },
          title: { display: true, text: 'Game Popularity', color: '#fff' },
        },
      },
    };

    this.popularityChart = new Chart(this.popularityChartRef.nativeElement, popularityConfig);
  }
}
