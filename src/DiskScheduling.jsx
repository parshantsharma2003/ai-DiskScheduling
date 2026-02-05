import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const DiskScheduling = () => {
    const [requests, setRequests] = useState('98 183 37 122 14 124 65 67');
    const [headPosition, setHeadPosition] = useState('53');
    const [diskSize, setDiskSize] = useState(200);
    const [results, setResults] = useState(null);
    const [error, setError] = useState('');
    const [isAnimating, setIsAnimating] = useState(false);
    const [animationStep, setAnimationStep] = useState(0);
    const [animationAlgorithm, setAnimationAlgorithm] = useState('FCFS');
    const [animationSpeed, setAnimationSpeed] = useState(1000);

    // Disk Scheduling Algorithms
    const fcfsScheduling = (reqArray, head) => {
        let totalSeekTime = 0;
        const seekSequence = [head]; // Start with initial head position
        const movements = [];

        reqArray.forEach((request) => {
            const distance = Math.abs(head - request);
            movements.push({ from: head, to: request, distance });
            totalSeekTime += distance;
            head = request;
            seekSequence.push(request);
        });

        return { seekSequence, totalSeekTime, movements };
    };

    const sstfScheduling = (reqArray, head) => {
        let totalSeekTime = 0;
        const seekSequence = [head]; // Start with initial head position
        const movements = [];
        let remainingRequests = [...reqArray];

        while (remainingRequests.length > 0) {
            const closestRequest = remainingRequests.reduce((prev, curr) => (
                Math.abs(curr - head) < Math.abs(prev - head) ? curr : prev
            ));

            const distance = Math.abs(head - closestRequest);
            movements.push({ from: head, to: closestRequest, distance });
            totalSeekTime += distance;
            head = closestRequest;
            seekSequence.push(closestRequest);
            remainingRequests = remainingRequests.filter(r => r !== closestRequest);
        }

        return { seekSequence, totalSeekTime, movements };
    };

    const scanScheduling = (reqArray, head, diskSize) => {
        let totalSeekTime = 0;
        const seekSequence = [head]; // Start with initial head position
        const movements = [];
        const sortedRequests = reqArray.sort((a, b) => a - b);

        const left = sortedRequests.filter(r => r < head);
        const right = sortedRequests.filter(r => r > head);

        // Go right first, then left
        for (const r of right) {
            const distance = Math.abs(head - r);
            movements.push({ from: head, to: r, distance });
            totalSeekTime += distance;
            head = r;
            seekSequence.push(r);
        }

        // Go to the disk end if not already there
        if (head < diskSize - 1) {
            const distance = Math.abs(head - (diskSize - 1));
            movements.push({ from: head, to: diskSize - 1, distance });
            totalSeekTime += distance;
            head = diskSize - 1;
            seekSequence.push(diskSize - 1);
        }

        // Then go left
        for (const r of left.reverse()) {
            const distance = Math.abs(head - r);
            movements.push({ from: head, to: r, distance });
            totalSeekTime += distance;
            head = r;
            seekSequence.push(r);
        }

        return { seekSequence, totalSeekTime, movements };
    };

    const cScanScheduling = (reqArray, head, diskSize) => {
        let totalSeekTime = 0;
        const seekSequence = [head]; // Start with initial head position
        const movements = [];
        const sortedRequests = reqArray.sort((a, b) => a - b);

        const left = sortedRequests.filter(r => r < head);
        const right = sortedRequests.filter(r => r > head);

        // Go right first
        for (const r of right) {
            const distance = Math.abs(head - r);
            movements.push({ from: head, to: r, distance });
            totalSeekTime += distance;
            head = r;
            seekSequence.push(r);
        }

        // Go to the end
        if (head < diskSize - 1) {
            const distance = Math.abs(head - (diskSize - 1));
            movements.push({ from: head, to: diskSize - 1, distance });
            totalSeekTime += distance;
            head = diskSize - 1;
            seekSequence.push(diskSize - 1);
        }

        // Jump to the beginning
        const jumpDistance = diskSize - 1; // This is typically not counted in the seek time
        movements.push({ from: head, to: 0, distance: 0, isJump: true });
        head = 0;
        seekSequence.push(0);

        // Then process left requests from beginning
        for (const r of left) {
            const distance = Math.abs(head - r);
            movements.push({ from: head, to: r, distance });
            totalSeekTime += distance;
            head = r;
            seekSequence.push(r);
        }

        return { seekSequence, totalSeekTime, movements };
    };

    // Function to handle calculation on button click
    const handleCalculation = () => {
        if (!requests || !headPosition) {
            setError('Please fill in both fields with valid inputs.');
            return;
        }

        const reqArray = requests.split(/[ ,]+/).map(Number);
        const head = Number(headPosition);

        // Validate inputs
        if (reqArray.some(isNaN) || isNaN(head)) {
            setError('Please enter valid numbers for requests and head position.');
            return;
        }

        if (head >= diskSize || head < 0) {
            setError(`Head position must be between 0 and ${diskSize - 1}.`);
            return;
        }

        if (reqArray.some(r => r >= diskSize || r < 0)) {
            setError(`All requests must be between 0 and ${diskSize - 1}.`);
            return;
        }

        setError(''); // Clear any previous errors

        const fcfsResult = fcfsScheduling(reqArray, head);
        const sstfResult = sstfScheduling(reqArray, head);
        const scanResult = scanScheduling(reqArray, head, diskSize);
        const cScanResult = cScanScheduling(reqArray, head, diskSize);

        setResults({
            FCFS: fcfsResult,
            SSTF: sstfResult,
            SCAN: scanResult,
            CSCAN: cScanResult
        });
    };

    // Function to reset inputs and results
    const resetInputs = () => {
        setRequests('');
        setHeadPosition('');
        setResults(null);
        setError('');
        setIsAnimating(false);
        setAnimationStep(0);
    };

    // Handle animation
    useEffect(() => {
        let interval;
        if (isAnimating && results) {
            interval = setInterval(() => {
                setAnimationStep(prev => {
                    const nextStep = prev + 1;
                    if (nextStep >= results[animationAlgorithm].seekSequence.length) {
                        setIsAnimating(false);
                        return 0;
                    }
                    return nextStep;
                });
            }, animationSpeed);
        }
        return () => clearInterval(interval);
    }, [isAnimating, results, animationAlgorithm, animationSpeed]);

    // Graph Data Preparation
    const createGraphData = (algorithmData) => {
        if (!algorithmData) return [];
        return algorithmData.seekSequence.map((value, index) => ({
            step: index,
            position: value
        }));
    };

    // Create All-in-One Graph Data
    const createAllInOneGraphData = () => {
        if (!results) return [];
        
        const maxLength = Math.max(
            results.FCFS.seekSequence.length,
            results.SSTF.seekSequence.length,
            results.SCAN.seekSequence.length,
            results.CSCAN.seekSequence.length
        );
        
        const data = [];
        
        for (let i = 0; i < maxLength; i++) {
            data.push({
                step: i,
                FCFS: results.FCFS.seekSequence[i] !== undefined ? results.FCFS.seekSequence[i] : null,
                SSTF: results.SSTF.seekSequence[i] !== undefined ? results.SSTF.seekSequence[i] : null,
                SCAN: results.SCAN.seekSequence[i] !== undefined ? results.SCAN.seekSequence[i] : null,
                CSCAN: results.CSCAN.seekSequence[i] !== undefined ? results.CSCAN.seekSequence[i] : null
            });
        }
        
        return data;
    };

    // Helper to generate random requests
    const generateRandomRequests = () => {
        const count = Math.floor(Math.random() * 8) + 5; // 5-12 requests
        const randomReqs = [];
        for (let i = 0; i < count; i++) {
            randomReqs.push(Math.floor(Math.random() * diskSize));
        }
        setRequests(randomReqs.join(' '));
        setHeadPosition(Math.floor(Math.random() * diskSize).toString());
    };

    // Disk Visualization Component
    const DiskVisualization = ({ currentPosition, requests, diskSize }) => {
        return (
            <div className="relative w-full h-16 bg-gray-200 rounded-md mb-6">
                {/* Track */}
                <div className="absolute w-full h-1 bg-gray-400 top-1/2 transform -translate-y-1/2"></div>
                
                {/* Scale markers */}
                {[...Array(11)].map((_, i) => {
                    const position = (i * (diskSize - 1) / 10);
                    return (
                        <div 
                            key={i} 
                            className="absolute top-0 h-full w-px bg-gray-400"
                            style={{ left: `${(position / (diskSize - 1)) * 100}%` }}
                        >
                            <span className="absolute bottom-0 transform -translate-x-1/2 text-xs">
                                {position.toFixed(0)}
                            </span>
                        </div>
                    );
                })}
                
                {/* Request points */}
                {requests && requests.split(/[ ,]+/).map((req, index) => {
                    const position = Number(req);
                    if (isNaN(position)) return null;
                    return (
                        <div 
                            key={index}
                            className="absolute top-1/2 transform -translate-y-1/2 -translate-x-1/2 w-2 h-2 bg-blue-500 rounded-full"
                            style={{ left: `${(position / (diskSize - 1)) * 100}%` }}
                            title={`Request: ${position}`}
                        ></div>
                    );
                })}
                
                {/* Head position */}
                {currentPosition !== undefined && (
                    <div 
                        className="absolute top-1/2 transform -translate-y-1/2 -translate-x-1/2 w-4 h-8 bg-red-500 rounded-md z-10 transition-all duration-500 ease-in-out"
                        style={{ left: `${(currentPosition / (diskSize - 1)) * 100}%` }}
                    >
                        <div className="text-gray-700 text-xs font-bold text-center">H</div>
                    </div>
                )}
            </div>
        );
    };

    // Algorithm info components
    const AlgorithmInfo = () => {
        return (
            <div className="bg-white p-4 rounded-lg shadow mb-6 text-gray-700">
                <h3 className="text-lg font-semibold mb-2">Algorithm Explanations</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-gray-50 p-3 rounded">
                        <h4 className="font-medium text-blue-700">FCFS (First Come First Served)</h4>
                        <p className="text-sm">Processes requests in the order they arrive, without optimization.</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded">
                        <h4 className="font-medium text-green-700">SSTF (Shortest Seek Time First)</h4>
                        <p className="text-sm">Selects the request with the shortest seek time from the current head position.</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded">
                        <h4 className="font-medium text-orange-700">SCAN (Elevator)</h4>
                        <p className="text-sm">Moves in one direction until the end of the disk, then reverses to serve remaining requests.</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded">
                        <h4 className="font-medium text-purple-700">C-SCAN (Circular SCAN)</h4>
                        <p className="text-sm">Similar to SCAN but jumps back to the beginning after reaching the end instead of reversing direction.</p>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="max-w-7xl mx-auto p-4 bg-gray-50 min-h-screen">
            <div className=" rounded-lg shadow-lg p-6 mb-6">
                <h2 className="text-2xl font-bold text-center mb-6 text-indigo-700">
                    AI-Enhanced Disk Scheduling Simulator <span className='text-red-500 font-bold text-3xl'> by pandit ji</span>
                </h2>

                <div className="mb-6">
                    <label className="block text-gray-700 font-medium mb-2">Disk Size Configuration</label>
                    <div className="flex items-center">
                        <input
                            type="range"
                            min="100"
                            max="1000"
                            value={diskSize}
                            onChange={(e) => setDiskSize(Number(e.target.value))}
                            className="w-full mr-4"
                        />
                        <span className="text-gray-700 min-w-[80px]">{diskSize} cylinders</span>
                    </div>
                </div>

                <div className="mb-6">
                    <DiskVisualization 
                        currentPosition={isAnimating && results ? 
                            results[animationAlgorithm].seekSequence[animationStep] : 
                            headPosition ? Number(headPosition) : 0}
                        requests={requests}
                        diskSize={diskSize}
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div>
                        <label className="block text-gray-700 font-medium mb-2">Disk Requests (space or comma separated)</label>
                        <div className="flex">
                            <input 
                                type="text"
                                placeholder="E.g., 98 183 37 122 14 124 65 67"
                                value={requests}
                                onChange={(e) => setRequests(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-md text-gray-700 bg-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                            <button 
                                onClick={generateRandomRequests}
                                className="ml-2 px-3 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                                title="Generate random requests"
                            >
                                🎲
                            </button>
                        </div>
                    </div>
                    <div>
                        <label className="block text-gray-700 font-medium mb-2">Initial Head Position</label>
                        <input
                            type="number"
                            placeholder="Enter initial head position"
                            value={headPosition}
                            min="0"
                            max={diskSize - 1}
                            onChange={(e) => setHeadPosition(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 text-gray-700 bg-gray-100  rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>
                </div>

                <div className="flex flex-wrap justify-center gap-4 mb-6">
                    <button 
                        onClick={handleCalculation}
                        className="px-6 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                        Calculate All Algorithms
                    </button>
                    <button 
                        onClick={resetInputs}
                        className="px-6 py-2 bg-gray-300 text-white rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
                    >
                        Clear All
                    </button>
                </div>

                {error && (
                    <div className="p-4 mb-6 bg-red-100 border-l-4 border-red-500 text-red-700">
                        <p>{error}</p>
                    </div>
                )}

                {results && (
                    <div className="results-section">
                        <h3 className="text-xl text-gray-700 font-semibold mb-4">Results:</h3>

                        {/* Animation Controls */}
                        <div className="bg-gray-100 p-4 rounded-lg mb-6">
                            <h4 className="font-medium text-gray-700 mb-2">Animation Controls</h4>
                            <div className="flex flex-wrap items-center gap-4">
                                <select 
                                    value={animationAlgorithm}
                                    onChange={(e) => {
                                        setAnimationAlgorithm(e.target.value);
                                        setAnimationStep(0);
                                    }}
                                    className="px-3 py-2 text-gray-700 border border-gray-300 rounded-md"
                                >
                                    <option value="FCFS">FCFS</option>
                                    <option value="SSTF">SSTF</option>
                                    <option value="SCAN">SCAN</option>
                                    <option value="CSCAN">C-SCAN</option>
                                </select>
                                <button 
                                    onClick={() => {
                                        setIsAnimating(!isAnimating);
                                        if (!isAnimating) setAnimationStep(0);
                                    }}
                                    className={`px-4 py-2 rounded-md ${isAnimating ? 'bg-red-500 text-white' : 'bg-green-500 text-white'}`}
                                >
                                    {isAnimating ? 'Stop Animation' : 'Start Animation'}
                                </button>
                                <div className="flex items-center text-gray-700">
                                    <span className="mr-2">Speed:</span>
                                    <input 
                                        type="range" 
                                        min="200" 
                                        max="2000" 
                                        step="100"
                                        value={2200 - animationSpeed} // Invert so higher value = faster
                                        onChange={(e) => setAnimationSpeed(2200 - Number(e.target.value))}
                                    />
                                    <span className="ml-2">{((2200 - animationSpeed) / 2000 * 100).toFixed(0)}%</span>
                                </div>
                            </div>
                        </div>

                        {/* Display Results in Table Format */}
                        <div className="overflow-x-auto mb-6 text-gray-700">
                            <table className="w-full border-collapse border border-gray-300">
                                <thead className="bg-gray-100 text-gray-700s">
                                    <tr>
                                        <th className="border border-gray-300 px-4 py-2">Algorithm</th>
                                        <th className="border border-gray-300 px-4 py-2">Total Seek Time</th>
                                        <th className="border border-gray-300 px-4 py-2">Average Seek Time</th>
                                        <th className="border border-gray-300 px-4 py-2">Efficiency Ratio</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {['FCFS', 'SSTF', 'SCAN', 'CSCAN'].map((alg) => {
                                        const efficiency = results.SSTF.totalSeekTime / results[alg].totalSeekTime * 100;
                                        const avgSeekTime = results[alg].totalSeekTime / (results[alg].seekSequence.length - 1);
                                        
                                        return (
                                            <tr key={alg} className={animationAlgorithm === alg ? 'bg-indigo-50' : ''}>
                                                <td className="border border-gray-300 px-4 py-2 font-medium text-gray-700">
                                                    {alg}
                                                </td>
                                                <td className="border border-gray-300 px-4 py-2 text-gray-700">
                                                    {results[alg].totalSeekTime}
                                                </td>
                                                <td className="border border-gray-300 px-4 py-2 text-gray-700">
                                                    {avgSeekTime.toFixed(2)}
                                                </td>
                                                <td className="border border-gray-300 px-4 py-2 text-gray-700">
                                                    {alg === 'SSTF' ? '100%' : `${efficiency.toFixed(2)}%`}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Sequence details */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 text-gray-700">
                            {['FCFS', 'SSTF', 'SCAN', 'CSCAN'].map((alg) => (
                                <div 
                                    key={alg} 
                                    className={`p-4 rounded-lg shadow ${
                                        animationAlgorithm === alg ? 'border-2 border-indigo-500' : 'border border-gray-200'
                                    }`}
                                >
                                    <h4 className="font-medium mb-2">{alg} Seek Sequence:</h4>
                                    <div className="bg-gray-50 p-2 rounded text-sm overflow-x-auto">
                                        {results[alg].seekSequence.map((pos, idx) => (
                                            <span 
                                                key={idx} 
                                                className={`inline-block mr-1 px-1 rounded ${
                                                    animationAlgorithm === alg && animationStep === idx ? 
                                                    'bg-indigo-500 text-white' : 'bg-gray-200'
                                                }`}
                                            >
                                                {pos}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* All-in-One Graph */}
                        <div className="mb-6 text-gray-700">
                            <h4 className="font-medium mb-2">Visual Comparison of Algorithms</h4>
                            <div className="bg-white p-2 rounded-lg shadow border border-gray-200">
                                <ResponsiveContainer width="100%" height={400}>
                                    <LineChart data={createAllInOneGraphData()}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="step" label={{ value: 'Step', position: 'insideBottomRight', offset: -5 }} />
                                        <YAxis label={{ value: 'Cylinder Position', angle: -90, position: 'insideLeft' }} domain={[0, diskSize - 1]} />
                                        <Tooltip />
                                        <Legend />
                                        <Line type="monotone" dataKey="FCFS" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                                        <Line type="monotone" dataKey="SSTF" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                                        <Line type="monotone" dataKey="SCAN" stroke="#f97316" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                                        <Line type="monotone" dataKey="CSCAN" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Algorithm Info */}
                        <AlgorithmInfo />
                    </div>
                )}
            </div>
        </div>
    );
};

export default DiskScheduling;
