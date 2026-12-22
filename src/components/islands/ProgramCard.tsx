import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowRight } from 'lucide-react';

interface ProgramCardProps {
  name: string;
  ageRange: string;
  description: string;
  picture: string;
  price: number;
  currency?: string;
}

const ProgramCard = ({
  name,
  ageRange,
  description,
  picture,
}: ProgramCardProps) => {
  return (
    <Card className="p-8 bg-card border-0 shadow-card hover:shadow-soft transition-all duration-300 max-w-md mx-auto">
      <div className="space-y-6">
        {/* Age Badge */}
        <Badge variant="secondary" className="text-sm px-4 py-1.5">
          {ageRange}
        </Badge>

        {/* Program Name */}
        <h3 className="text-2xl font-bold text-foreground">{name}</h3>

        <div className="w-full h-48 bg-muted rounded-lg overflow-hidden">
          {picture ? (
            <img
              src={picture}
              alt={name}
              className="w-full h-full object-cover"
            />
          ) : null}
        </div>

        {/* Description */}
        <p className="text-muted-foreground leading-relaxed">{description}</p>

        {/* CTA Button */}
        <Button
          variant="hero"
          size="xl"
          className="w-full group"
          onClick={() => window.location.href = '/program'}
        >
          Learn more
          <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
        </Button>
      </div>
    </Card>
  );
};

export default ProgramCard;
