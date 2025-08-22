/**
 * Unit Tests for AudioProcessor
 * Tests audio compression and chunking functionality
 */

const AudioProcessor = require('../utils/audioProcessor');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const EventEmitter = require('events');

// Mock dependencies
jest.mock('fs');
jest.mock('child_process');

describe('AudioProcessor', () => {
    let audioProcessor;
    let mockSpawn;

    beforeEach(() => {
        jest.clearAllMocks();
        
        // Mock fs functions
        fs.existsSync = jest.fn().mockReturnValue(true);
        fs.mkdirSync = jest.fn();
        fs.statSync = jest.fn().mockReturnValue({
            size: 5 * 1024 * 1024 // 5MB
        });
        fs.unlinkSync = jest.fn();
        
        // Create mock spawn process
        mockSpawn = new EventEmitter();
        mockSpawn.stdout = new EventEmitter();
        mockSpawn.stderr = new EventEmitter();
        
        spawn.mockReturnValue(mockSpawn);
        
        audioProcessor = new AudioProcessor();
    });

    describe('Constructor', () => {
        test('should create output directory if it does not exist', () => {
            fs.existsSync.mockReturnValue(false);
            new AudioProcessor();
            expect(fs.mkdirSync).toHaveBeenCalled();
        });

        test('should not create directory if it exists', () => {
            fs.existsSync.mockReturnValue(true);
            new AudioProcessor();
            expect(fs.mkdirSync).not.toHaveBeenCalled();
        });
    });

    describe('compressAudio', () => {
        test('should compress audio successfully', async () => {
            const inputPath = '/test/input.mp3';
            const outputFileName = 'output.mp3';
            
            const compressionPromise = audioProcessor.compressAudio(inputPath, outputFileName);
            
            // Simulate successful compression
            setTimeout(() => {
                mockSpawn.emit('close', 0);
            }, 10);
            
            const result = await compressionPromise;
            expect(result).toContain(outputFileName);
            expect(spawn).toHaveBeenCalledWith('ffmpeg', expect.arrayContaining([
                '-i', inputPath,
                '-acodec', 'mp3',
                '-ab', '32k',
                '-ac', '1',
                '-ar', '16000'
            ]));
        });

        test('should handle compression failure', async () => {
            const inputPath = '/test/input.mp3';
            const outputFileName = 'output.mp3';
            
            const compressionPromise = audioProcessor.compressAudio(inputPath, outputFileName);
            
            // Simulate compression failure
            setTimeout(() => {
                mockSpawn.stderr.emit('data', 'Error occurred');
                mockSpawn.emit('close', 1);
            }, 10);
            
            await expect(compressionPromise).rejects.toThrow('Audio compression failed');
        });

        test('should handle ffmpeg not found', async () => {
            spawn.mockImplementation(() => {
                const emitter = new EventEmitter();
                emitter.stderr = new EventEmitter();
                emitter.stdout = new EventEmitter();
                setTimeout(() => emitter.emit('error', new Error('Command not found')), 10);
                return emitter;
            });
            
            await expect(audioProcessor.compressAudio('/test/input.mp3', 'output.mp3'))
                .rejects.toThrow('Failed to start ffmpeg');
        });
    });

    describe('splitAudioIntoChunks', () => {
        test('should split audio into chunks successfully', async () => {
            const inputPath = '/test/input.mp3';
            const baseFileName = 'test';
            const chunkDuration = 120;
            
            // Mock createAudioChunk to return paths first
            audioProcessor.createAudioChunk = jest.fn()
                .mockResolvedValueOnce('/output/test_chunk_1.mp3')
                .mockResolvedValueOnce('/output/test_chunk_2.mp3')
                .mockResolvedValueOnce('/output/test_chunk_3.mp3');
            
            // Mock ffprobe to return duration
            spawn.mockReturnValueOnce((() => {
                const emitter = new EventEmitter();
                emitter.stdout = new EventEmitter();
                emitter.stderr = new EventEmitter();
                setTimeout(() => {
                    emitter.stdout.emit('data', '300.5'); // 5 minutes
                    emitter.emit('close', 0);
                }, 10);
                return emitter;
            })());
            
            const chunks = await audioProcessor.splitAudioIntoChunks(inputPath, baseFileName, chunkDuration);
            
            expect(chunks).toHaveLength(3);
            expect(audioProcessor.createAudioChunk).toHaveBeenCalledTimes(3);
        });

        test('should handle ffprobe failure', async () => {
            spawn.mockImplementation(() => {
                const emitter = new EventEmitter();
                emitter.stdout = new EventEmitter();
                emitter.stderr = new EventEmitter();
                setTimeout(() => emitter.emit('close', 1), 10);
                return emitter;
            });
            
            await expect(audioProcessor.splitAudioIntoChunks('/test/input.mp3', 'test'))
                .rejects.toThrow('Failed to get audio duration');
        });
    });

    describe('createAudioChunk', () => {
        test('should create audio chunk successfully', async () => {
            const inputPath = '/test/input.mp3';
            const chunkFileName = 'chunk.mp3';
            const startTime = 60;
            const duration = 120;
            
            const chunkPromise = audioProcessor.createAudioChunk(inputPath, chunkFileName, startTime, duration);
            
            setTimeout(() => {
                mockSpawn.emit('close', 0);
            }, 10);
            
            const result = await chunkPromise;
            expect(result).toContain(chunkFileName);
            expect(spawn).toHaveBeenCalledWith('ffmpeg', expect.arrayContaining([
                '-i', inputPath,
                '-ss', '60',
                '-t', '120'
            ]));
        });

        test('should handle chunk creation failure', async () => {
            const chunkPromise = audioProcessor.createAudioChunk('/test/input.mp3', 'chunk.mp3', 0, 120);
            
            setTimeout(() => {
                mockSpawn.emit('close', 1);
            }, 10);
            
            await expect(chunkPromise).rejects.toThrow('Chunk creation failed');
        });
    });

    describe('quickCompress', () => {
        test('should call compressAudio with correct parameters', async () => {
            audioProcessor.compressAudio = jest.fn().mockResolvedValue('/output/compressed.mp3');
            
            const result = await audioProcessor.quickCompress('/test/input.mp3', 'file123');
            
            expect(audioProcessor.compressAudio).toHaveBeenCalledWith(
                '/test/input.mp3',
                'file123_compressed.mp3'
            );
            expect(result).toBe('/output/compressed.mp3');
        });
    });

    describe('cleanupFiles', () => {
        test('should cleanup existing files', () => {
            fs.existsSync.mockReturnValue(true);
            const filePaths = ['/test/file1.mp3', '/test/file2.mp3'];
            
            audioProcessor.cleanupFiles(filePaths);
            
            expect(fs.unlinkSync).toHaveBeenCalledTimes(2);
            expect(fs.unlinkSync).toHaveBeenCalledWith('/test/file1.mp3');
            expect(fs.unlinkSync).toHaveBeenCalledWith('/test/file2.mp3');
        });

        test('should skip non-existent files', () => {
            fs.existsSync.mockReturnValue(false);
            const filePaths = ['/test/file1.mp3'];
            
            audioProcessor.cleanupFiles(filePaths);
            
            expect(fs.unlinkSync).not.toHaveBeenCalled();
        });

        test('should handle cleanup errors gracefully', () => {
            fs.existsSync.mockReturnValue(true);
            fs.unlinkSync.mockImplementation(() => {
                throw new Error('Permission denied');
            });
            
            const filePaths = ['/test/file1.mp3'];
            
            // Should not throw
            expect(() => audioProcessor.cleanupFiles(filePaths)).not.toThrow();
        });
    });

    describe('getFileSizeMB', () => {
        test('should return file size in MB', () => {
            const sizeBytes = 10 * 1024 * 1024; // 10MB
            fs.statSync.mockReturnValue({ size: sizeBytes });
            
            const sizeMB = audioProcessor.getFileSizeMB('/test/file.mp3');
            
            expect(sizeMB).toBe(10);
        });

        test('should handle decimal sizes correctly', () => {
            const sizeBytes = 5.5 * 1024 * 1024; // 5.5MB
            fs.statSync.mockReturnValue({ size: sizeBytes });
            
            const sizeMB = audioProcessor.getFileSizeMB('/test/file.mp3');
            
            expect(sizeMB).toBeCloseTo(5.5, 2);
        });
    });

    describe('Parallel Processing Integration', () => {
        test('should handle multiple chunk processing', async () => {
            const inputPath = '/test/large-audio.mp3';
            const baseFileName = 'large';
            
            // Mock duration check returning long audio
            let ffprobeCall = true;
            spawn.mockImplementation(() => {
                const emitter = new EventEmitter();
                emitter.stdout = new EventEmitter();
                emitter.stderr = new EventEmitter();
                
                if (ffprobeCall) {
                    ffprobeCall = false;
                    setTimeout(() => {
                        emitter.stdout.emit('data', '600'); // 10 minutes
                        emitter.emit('close', 0);
                    }, 10);
                } else {
                    setTimeout(() => emitter.emit('close', 0), 10);
                }
                
                return emitter;
            });
            
            audioProcessor.createAudioChunk = jest.fn()
                .mockImplementation((input, fileName) => 
                    Promise.resolve(`/output/${fileName}`)
                );
            
            const chunks = await audioProcessor.splitAudioIntoChunks(inputPath, baseFileName, 120);
            
            // Should create 5 chunks for 10-minute audio with 2-minute chunks
            expect(chunks).toHaveLength(5);
            expect(audioProcessor.createAudioChunk).toHaveBeenCalledTimes(5);
        });
    });

    describe('Edge Cases', () => {
        test('should handle empty file paths', async () => {
            // Mock spawn to fail immediately for empty path
            spawn.mockReturnValueOnce((() => {
                const emitter = new EventEmitter();
                emitter.stderr = new EventEmitter();
                emitter.stdout = new EventEmitter();
                setTimeout(() => {
                    emitter.stderr.emit('data', 'No input file specified');
                    emitter.emit('close', 1);
                }, 10);
                return emitter;
            })());
            
            await expect(audioProcessor.compressAudio('', 'output.mp3'))
                .rejects.toThrow('Audio compression failed');
        });

        test('should handle very small chunk durations', async () => {
            let ffprobeCall = true;
            spawn.mockImplementation(() => {
                const emitter = new EventEmitter();
                emitter.stdout = new EventEmitter();
                emitter.stderr = new EventEmitter();
                
                if (ffprobeCall) {
                    ffprobeCall = false;
                    setTimeout(() => {
                        emitter.stdout.emit('data', '10'); // 10 seconds
                        emitter.emit('close', 0);
                    }, 10);
                } else {
                    setTimeout(() => emitter.emit('close', 0), 10);
                }
                
                return emitter;
            });
            
            audioProcessor.createAudioChunk = jest.fn().mockResolvedValue('/output/chunk.mp3');
            
            const chunks = await audioProcessor.splitAudioIntoChunks('/test/input.mp3', 'test', 5);
            
            expect(chunks).toHaveLength(2);
        });
    });
});