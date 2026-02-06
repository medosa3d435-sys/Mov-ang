import { Component, OnInit } from '@angular/core';
import { MovieService } from '../../../../service/movie.service';
import { ActivatedRoute } from '@angular/router';
import { MonoTypeOperatorFunction } from 'rxjs';
import { Movie } from '../../../../model/movies.interface';
import { PageEvent } from '@angular/material/paginator';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { gsap } from 'gsap';
import {
  AfterViewInit,
  ViewChildren,
  ElementRef,
  QueryList,
} from '@angular/core';

@Component({
  selector: 'app-movies',
  standalone: false,
  templateUrl: './movies.component.html',
  styleUrls: ['./movies.component.css'],
})
export class MoviesComponent implements OnInit, AfterViewInit {
  loading = false;
  currentPage = 1;
  movies: Movie[] = [];
  totalItems = 0;
  isInViewport = false;
  pageSize = 10;
  @ViewChildren('moviecard') moviecard!: QueryList<ElementRef>;
  private scrollTriggers: ScrollTrigger[] = [];
  private animationTimeout: any;

  constructor(
    private movieService: MovieService,
    private route: ActivatedRoute
  ) {}
  ngOnInit(): void {
    this.loadMovie();
  }
  ngAfterViewInit() {
    gsap.registerPlugin(ScrollTrigger);

    // استخدام subscription مع cleanup
    this.moviecard.changes.subscribe(() => {
      this.safeAnimateCards();
    });

    // أنيميشن أولي بعد فترة كافية
    setTimeout(() => this.safeAnimateCards(), 100);
  }

  ngOnDestroy() {
    // تنظيف كامل
    this.cleanupAnimations();
    if (this.animationTimeout) {
      clearTimeout(this.animationTimeout);
    }
  }

  loadMovie(): void {
    this.loading = true;

    // تنظيف الأنيميشنات القديمة أولاً
    this.cleanupAnimations();

    this.movieService.getMovies(this.currentPage).subscribe({
      next: (response) => {
        console.log(response);

        this.movies = response.results;
        this.totalItems = response.total_results;
        this.loading = false;

        // تأخير كافي لضمان render الـ DOM
        this.animationTimeout = setTimeout(() => this.safeAnimateCards(), 100);
      },
      error: (error) => {
        console.error('Error loading movies', error);
        this.loading = false;
      },
    });
  }

private cleanupAnimations(): void {
    // قتل جميع الـ ScrollTriggers
    this.scrollTriggers.forEach(trigger => {
      if (trigger && !trigger.kill) {
        trigger.kill();
      }
    });
    this.scrollTriggers = [];
  }

  private safeAnimateCards(): void {
    // تنظيف أي أنيميشنات سابقة
    this.cleanupAnimations();

    // التحقق من وجود العناصر
    if (!this.moviecard || this.moviecard.length === 0) {
      console.log('No movie cards found for animation');
      return;
    }

    // تصفية العناصر الصالحة فقط
    const validCards = this.moviecard
      .toArray()
      .filter(card =>
        card &&
        card.nativeElement &&
        card.nativeElement.nodeType === Node.ELEMENT_NODE
      );

    if (validCards.length === 0) {
      console.log('No valid movie cards found for animation');
      return;
    }

    console.log(`Animating ${validCards.length} cards`);

    // تطبيق الأنيميشن على العناصر الصالحة فقط
    validCards.forEach((card, i) => {
      try {
        // إعادة تعيين الخصائص أولاً
        gsap.set(card.nativeElement, { opacity: 1, y: 0 });

        const animation = gsap.from(card.nativeElement, {
          opacity: 0,
          y: 50,
          duration: 0.8,
          ease: 'power3.out',
          delay: i * 0.1, // تقليل التأخير قليلاً
          scrollTrigger: {
            trigger: card.nativeElement,
            start: 'top 85%',
            end: 'bottom 60%',
            toggleActions: 'play none none reverse',
            markers: false, // تعطيل markers في production
          },
        });

        // حفظ الـ ScrollTrigger للإدارة
        if (animation.scrollTrigger) {
          this.scrollTriggers.push(animation.scrollTrigger);
        }
      } catch (error) {
        console.warn('Error animating card:', error);
      }
    });

    // تحديث ScrollTrigger بعد كل التغييرات
    setTimeout(() => {
      ScrollTrigger.refresh();
    }, 150);
  }
  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex + 1;
    this.loadMovie();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  onScroll() {
    this.loadMovie();
  }
}
