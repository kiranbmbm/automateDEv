import React from 'react';
import { Box, Typography } from '@mui/material';

interface CardProps {
    // Add props here
}

export const Card: React.FC<CardProps> = () => {
    return (
        <Box>
            <Typography variant="h6">Card</Typography>
            {/* Add component content */}
        </Box>
    );
};

export default Card;
