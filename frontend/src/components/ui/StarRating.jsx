import React from 'react';
import { FaStar, FaStarHalfAlt } from 'react-icons/fa';

const StarRating = ({ rating = 0, count = 0, showCount = true, size = 'md' }) => {
    const sizeClasses = {
        sm: 'text-sm',
        md: 'text-base',
        lg: 'text-lg',
        xl: 'text-xl'
    };

    const renderStars = (value) => {
        const stars = [];
        const fullStars = Math.floor(value);
        const hasHalfStar = value % 1 >= 0.5;

        for (let i = 0; i < fullStars; i++) {
            stars.push(<FaStar key={i} className={`text-yellow-400 ${sizeClasses[size]}`} />);
        }

        if (hasHalfStar) {
            stars.push(<FaStarHalfAlt key="half" className={`text-yellow-400 ${sizeClasses[size]}`} />);
        }

        const emptyStars = 5 - stars.length;
        for (let i = 0; i < emptyStars; i++) {
            stars.push(<FaStar key={`empty-${i}`} className={`text-gray-600 ${sizeClasses[size]}`} />);
        }

        return stars;
    };

    return (
        <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5">
                {renderStars(rating)}
            </div>
            {showCount && count !== null && (
                <span className="text-gray-400 text-sm">
                    {rating.toFixed(1)} ({count} {count === 1 ? 'vote' : 'votes'})
                </span>
            )}
        </div>
    );
};

export default StarRating;
