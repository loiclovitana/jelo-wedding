import { useEffect, useState } from 'react';

const WEDDING_DATE_MS = new Date('May 22, 2027 15:00:00').getTime();

interface RemainingTime {
  expired: boolean;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

function computeRemainingTime(): RemainingTime {
  const distance = WEDDING_DATE_MS - Date.now();

  if (distance < 0) {
    return {
      expired: true,
      days: '00',
      hours: '00',
      minutes: '00',
      seconds: '00',
    };
  }

  const days = Math.floor(distance / (1000 * 60 * 60 * 24));
  const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((distance % (1000 * 60)) / 1000);

  return {
    expired: false,
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
  };
}

export function Countdown() {
  const [remaining, setRemaining] = useState<RemainingTime>(computeRemainingTime);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setRemaining(computeRemainingTime());
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  if (remaining.expired) {
    return (
      <div className="countdown" id="countdown">
        <h3 style={{ color: 'var(--primary)' }}>Le grand jour est arrivé !</h3>
      </div>
    );
  }

  return (
    <div className="countdown" id="countdown">
      <div className="count-box">
        <div className="num" id="days">
          {remaining.days}
        </div>
        <div className="label">Jours</div>
      </div>
      <div className="count-box">
        <div className="num" id="hours">
          {remaining.hours}
        </div>
        <div className="label">Heures</div>
      </div>
      <div className="count-box">
        <div className="num" id="minutes">
          {remaining.minutes}
        </div>
        <div className="label">Min</div>
      </div>
      <div className="count-box">
        <div className="num" id="seconds">
          {remaining.seconds}
        </div>
        <div className="label">Sec</div>
      </div>
    </div>
  );
}
