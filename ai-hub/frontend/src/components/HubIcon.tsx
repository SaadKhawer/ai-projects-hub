import {
  Activity,
  Compass,
  Cpu,
  Droplets,
  FileCode2,
  FileText,
  Gem,
  HeartPulse,
  LineChart,
  Plane,
} from 'lucide-react';

interface HubIconProps {
  name: string;
  size?: number;
  className?: string;
}

export function HubIcon({ name, size = 18, className = '' }: HubIconProps) {
  const props = { size, strokeWidth: 1.75, className, 'aria-hidden': true as const };
  switch (name) {
    case 'Heartbeat':
      return <Activity {...props} />;
    case 'Drop':
      return <Droplets {...props} />;
    case 'Heart':
      return <HeartPulse {...props} />;
    case 'Diamond':
      return <Gem {...props} />;
    case 'AirplaneTilt':
      return <Plane {...props} />;
    case 'Article':
      return <FileText {...props} />;
    case 'FileCode':
      return <FileCode2 {...props} />;
    case 'Airplane':
      return <Compass {...props} />;
    case 'ChartLineUp':
      return <LineChart {...props} />;
    default:
      return <Cpu {...props} />;
  }
}
