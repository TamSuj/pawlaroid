import React from 'react';

interface PetImageProps {
  className?: string;
  style?: React.CSSProperties;
}

export const CatImage: React.FC<PetImageProps> = ({ className = '', style }) => (
  <img
    src="/images/cat.png"
    alt="Cat"
    className={className}
    style={{ 
      ...style, 
      backgroundColor: 'transparent',
      background: 'transparent',
      mixBlendMode: 'normal',
      imageRendering: 'auto',
    }}
    width={150}
    height={150}
  />
);

export const DogImage: React.FC<PetImageProps> = ({ className = '', style }) => (
  <img
    src="/images/dog.png"
    alt="Dog"
    className={className}
    style={{ 
      ...style, 
      backgroundColor: 'transparent',
      background: 'transparent',
      mixBlendMode: 'normal',
      imageRendering: 'auto',
    }}
    width={150}
    height={150}
  />
);

export const RabbitImage: React.FC<PetImageProps> = ({ className = '', style }) => (
  <img
    src="/images/rabbit.png"
    alt="Rabbit"
    className={className}
    style={{ 
      ...style, 
      backgroundColor: 'transparent',
      background: 'transparent',
      mixBlendMode: 'normal',
      imageRendering: 'auto',
    }}
    width={150}
    height={150}
  />
);

export const BearImage: React.FC<PetImageProps> = ({ className = '', style }) => (
  <img
    src="/images/bear.png"
    alt="Bear"
    className={className}
    style={{ 
      ...style, 
      backgroundColor: 'transparent',
      background: 'transparent',
      mixBlendMode: 'normal',
      imageRendering: 'auto',
    }}
    width={150}
    height={150}
  />
);

// Action poses for dynamic positioning
export const PetPeekImage: React.FC<PetImageProps & { pet: 'cat' | 'dog' | 'rabbit' | 'bear' }> = ({
  pet,
  className = '',
  style
}) => {
  const PetComponent = {
    cat: CatImage,
    dog: DogImage,
    rabbit: RabbitImage,
    bear: BearImage,
  }[pet];
  
  const { transform: existingTransform, ...restStyle } = style || {};
  
  return (
    <PetComponent
      className={className}
      style={{
        ...restStyle,
        transform: existingTransform 
          ? `${existingTransform} scale(0.8) rotate(-15deg)` 
          : 'scale(0.8) rotate(-15deg)',
      }}
    />
  );
};

export const PetOnHeadImage: React.FC<PetImageProps & { pet: 'cat' | 'dog' | 'rabbit' | 'bear' }> = ({ 
  pet, 
  className = '', 
  style 
}) => {
  const PetComponent = {
    cat: CatImage,
    dog: DogImage,
    rabbit: RabbitImage,
    bear: BearImage,
  }[pet];
  
  return <PetComponent className={className} style={{ ...style, transform: 'scale(0.6)' }} />;
};

export const PetBottomImage: React.FC<PetImageProps & { pet: 'cat' | 'dog' | 'rabbit' | 'bear' }> = ({ 
  pet, 
  className = '', 
  style 
}) => {
  const PetComponent = {
    cat: CatImage,
    dog: DogImage,
    rabbit: RabbitImage,
    bear: BearImage,
  }[pet];
  
  return <PetComponent className={className} style={style} />;
};
