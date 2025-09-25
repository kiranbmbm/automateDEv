import React from 'react';
import { Box, Typography } from '@mui/material';

interface InputProps {
    // Add props here
}

export const Input: React.FC<InputProps> = () => {
    return (
        <Box>
            <Typography variant="h6">Input</Typography>
            {/* Add component content */}
        </Box>
    );
};

export default Input;
